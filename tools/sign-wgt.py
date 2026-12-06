#!/usr/bin/env python3
"""Sign a Tizen web app (.wgt) like Tizen Studio does.

Implements the W3C widget digital-signature profile verified by Samsung TVs:
- author-signature.xml : every file digested, signed by the author key
- signature1.xml       : every file + author-signature.xml, signed by the distributor key
- RSA-SHA512 over exclusive-C14N SignedInfo, SHA-512 digests, #prop object (C14N 1.1)

Usage:
  python3 tools/sign-wgt.py --src . --out dist/TV-IPTV.wgt \
      --author tools/certs/author.p12 --dist tools/certs/distributor.p12 \
      --password-file tools/certs/password.txt
"""
import argparse
import base64
import hashlib
import io
import os
import sys
import urllib.parse
import zipfile

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.serialization import pkcs12

DSIG = "http://www.w3.org/2000/09/xmldsig#"
DSP = "http://www.w3.org/2009/xmldsig-properties"
SIG_FILES = ("author-signature.xml", "signature1.xml")
ALG_DIGEST = "http://www.w3.org/2001/04/xmlenc#sha512"
ALG_SIGN = "http://www.w3.org/2001/04/xmldsig-more#rsa-sha512"
ALG_EXC_C14N = "http://www.w3.org/2001/10/xml-exc-c14n#"
ALG_C14N11 = "http://www.w3.org/2006/12/xml-c14n11"


def esc(text):
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def attr(text):
    return esc(text).replace('"', "&quot;").replace("\t", "&#x9;").replace("\n", "&#xA;")


def b64(data):
    return base64.b64encode(data).decode()


def prop_object(sig_id, with_ns):
    role = "author" if sig_id == "AuthorSignature" else "distributor"
    ns = f' xmlns="{DSIG}"' if with_ns else ""

    def prop(pid, name, uri):
        uri_attr = f' URI="{uri}"' if uri else ""
        return (
            f'<SignatureProperty Id="{pid}" Target="#{sig_id}">'
            f"<dsp:{name}{uri_attr}></dsp:{name}></SignatureProperty>"
        )

    return (
        f'<Object{ns} Id="prop"><SignatureProperties xmlns:dsp="{DSP}">'
        + prop("profile", "Profile", "http://www.w3.org/ns/widgets-digsig#profile")
        + prop("role", "Role", f"http://www.w3.org/ns/widgets-digsig#role-{role}")
        + prop("identifier", "Identifier", None)
        + "</SignatureProperties></Object>"
    )


def signed_info(files, prop_digest, with_ns):
    ns = f' xmlns="{DSIG}"' if with_ns else ""
    refs = "".join(
        f'<Reference URI="{attr(urllib.parse.quote(name, safe="/"))}">'
        f'<DigestMethod Algorithm="{ALG_DIGEST}"></DigestMethod>'
        f"<DigestValue>{b64(hashlib.sha512(data).digest())}</DigestValue></Reference>"
        for name, data in files
    )
    return (
        f"<SignedInfo{ns}>"
        f'<CanonicalizationMethod Algorithm="{ALG_EXC_C14N}"></CanonicalizationMethod>'
        f'<SignatureMethod Algorithm="{ALG_SIGN}"></SignatureMethod>'
        + refs
        + '<Reference URI="#prop"><Transforms>'
        f'<Transform Algorithm="{ALG_C14N11}"></Transform></Transforms>'
        f'<DigestMethod Algorithm="{ALG_DIGEST}"></DigestMethod>'
        f"<DigestValue>{prop_digest}</DigestValue></Reference></SignedInfo>"
    )


def wrap76(text):
    return "\n".join(text[i:i + 76] for i in range(0, len(text), 76))


def make_signature(sig_id, files, key, chain):
    prop_digest = b64(hashlib.sha512(prop_object(sig_id, True).encode()).digest())
    info = signed_info(files, prop_digest, True).encode()
    sig = key.sign(info, padding.PKCS1v15(), hashes.SHA512())
    certs = "".join(
        f"<X509Certificate>\n{wrap76(b64(c.public_bytes(serialization.Encoding.DER)))}\n</X509Certificate>"
        for c in chain
    )
    return (
        f'<Signature xmlns="{DSIG}" Id="{sig_id}">'
        + signed_info(files, prop_digest, False)
        + f"<SignatureValue>{b64(sig)}</SignatureValue>"
        + f"<KeyInfo><X509Data>{certs}</X509Data></KeyInfo>"
        + prop_object(sig_id, False)
        + "</Signature>"
    ).encode()


def load_p12(path, password):
    with open(path, "rb") as fh:
        key, cert, extra = pkcs12.load_key_and_certificates(fh.read(), password.encode())
    if key is None or cert is None:
        raise SystemExit(f"{path}: no key/certificate")
    chain = [cert] + [c for c in (extra or []) if c.subject != c.issuer]
    return key, chain


def read_files(src):
    files = []
    for root, dirs, names in os.walk(src):
        dirs[:] = sorted(d for d in dirs if not d.startswith("."))
        for name in sorted(names):
            full = os.path.join(root, name)
            rel = os.path.relpath(full, src).replace(os.sep, "/")
            if rel in SIG_FILES or rel.startswith("dist/") or rel.startswith("tools/certs/"):
                continue
            if rel.split("/")[0] in (".git", "node_modules", "dist", "out", "test", "release", "legacy"):
                continue
            if name.startswith(".") or name.endswith((".wgt", ".bak")):
                continue
            with open(full, "rb") as fh:
                files.append((rel, fh.read()))
    files.sort(key=lambda item: item[0])
    if not any(name == "config.xml" for name, _ in files):
        raise SystemExit("config.xml is missing in the source directory")
    return files


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", default=".")
    parser.add_argument("--out", default="dist/TV-IPTV.wgt")
    parser.add_argument("--author", required=True)
    parser.add_argument("--dist", required=True, dest="distributor")
    parser.add_argument("--password-file", default="tools/certs/password.txt")
    parser.add_argument("--dist-password", default="tizenpkcs12passfordsigner")
    args = parser.parse_args()

    with open(args.password_file, encoding="utf-8") as fh:
        password = fh.read().strip()

    author_key, author_chain = load_p12(args.author, password)
    dist_key, dist_chain = load_p12(args.distributor, args.dist_password)
    files = read_files(args.src)

    author_sig = make_signature("AuthorSignature", files, author_key, author_chain)
    dist_sig = make_signature(
        "DistributorSignature",
        [("author-signature.xml", author_sig), *files],
        dist_key,
        dist_chain,
    )

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("author-signature.xml", author_sig)
        zf.writestr("signature1.xml", dist_sig)
        for name, data in files:
            zf.writestr(name, data)
    with open(args.out, "wb") as fh:
        fh.write(buffer.getvalue())

    size = os.path.getsize(args.out)
    print(f"signed {len(files)} files -> {args.out} ({size} bytes)")
    print(f"author     : {author_chain[0].subject.rfc4514_string()}")
    print(f"distributor: {dist_chain[0].subject.rfc4514_string()}")
    print(f"valid until: {dist_chain[0].not_valid_after_utc:%Y-%m-%d}")


if __name__ == "__main__":
    sys.exit(main())
