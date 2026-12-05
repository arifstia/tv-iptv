#!/usr/bin/env python3
"""Create the REA-style author certificate used by tools/sign-wgt.py.

A self-signed author certificate is what Tizen Studio generates for the
"author" role; the distributor certificate from Tizen Studio signs over it.
"""
import argparse
import datetime as dt
import os

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default="tools/certs/author.p12")
    parser.add_argument("--password-file", default="tools/certs/password.txt")
    parser.add_argument("--name", default="TVIPTV")
    parser.add_argument("--email", default="dev@tv-iptv.local")
    args = parser.parse_args()

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(args.password_file)), exist_ok=True)

    with open(args.password_file, encoding="utf-8") as fh:
        password = fh.read().strip()
    if not password:
        raise SystemExit("password file is empty")

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    subject = x509.Name([
        x509.NameAttribute(NameOID.COMMON_NAME, args.name),
        x509.NameAttribute(NameOID.EMAIL_ADDRESS, args.email),
        x509.NameAttribute(NameOID.ORGANIZATION_NAME, "TV IPTV"),
        x509.NameAttribute(NameOID.COUNTRY_NAME, "ID"),
    ])
    now = dt.datetime.now(dt.timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(subject)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - dt.timedelta(minutes=5))
        .not_valid_after(now + dt.timedelta(days=3650))
        .add_extension(x509.BasicConstraints(ca=True, path_length=None), critical=True)
        .sign(key, hashes.SHA256())
    )
    blob = pkcs12.serialize_key_and_certificates(
        args.name.encode(),
        key,
        cert,
        None,
        serialization.BestAvailableEncryption(password.encode()),
    )
    with open(args.out, "wb") as fh:
        fh.write(blob)
    print(f"author certificate -> {args.out}")
    print(f"valid until       : {cert.not_valid_after_utc:%Y-%m-%d}")
    print(f"subject           : {subject.rfc4514_string()}")


if __name__ == "__main__":
    main()
