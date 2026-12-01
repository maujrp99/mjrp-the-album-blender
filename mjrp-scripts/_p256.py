# cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 49ee0ed03 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
_p256.py - ECDSA P-256 / SHA-256 verification in pure Python (F385, CC-ADR-0070). The waiver's signature is checked HERE, not by an installed
program: a program in the account folder can be swapped by anyone in the same user, this file is versioned and read from the checkout.
Verification only (no secret is ever handled). Stdlib only.
"""
import base64
import hashlib

P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff
A = P - 3
B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b
N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551
G = (0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296,
     0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5)


def _add(p, q):
    if p is None:
        return q
    if q is None:
        return p
    if p[0] == q[0] and (p[1] + q[1]) % P == 0:
        return None
    if p == q:
        lam = (3 * p[0] * p[0] + A) * pow(2 * p[1], -1, P) % P
    else:
        lam = (q[1] - p[1]) * pow(q[0] - p[0], -1, P) % P
    x = (lam * lam - p[0] - q[0]) % P
    return x, (lam * (p[0] - x) - p[1]) % P


def _mul(k, p):
    r = None
    while k:
        if k & 1:
            r = _add(r, p)
        p = _add(p, p)
        k >>= 1
    return r


def _on_curve(pt):
    x, y = pt
    return 0 <= x < P and 0 <= y < P and (y * y - x * x * x - A * x - B) % P == 0


def _der_ints(sig):
    """(r, s) of a DER ECDSA signature, or None."""
    try:
        if sig[0] != 0x30 or sig[1] != len(sig) - 2:
            return None
        out, i = [], 2
        for _ in range(2):
            if sig[i] != 0x02:
                return None
            n = sig[i + 1]
            out.append(int.from_bytes(sig[i + 2:i + 2 + n], "big"))
            i += 2 + n
        return tuple(out) if i == len(sig) else None
    except IndexError:
        return None


def verify(public_b64, data, signature_b64):
    """True only when `signature_b64` (DER, base64) is the key's (x9.63 uncompressed, base64) ECDSA signature of sha256(data)."""
    try:
        pub = base64.b64decode(public_b64, validate=True)
        sig = base64.b64decode(signature_b64, validate=True)
    except (ValueError, TypeError):
        return False
    if len(pub) != 65 or pub[0] != 4:
        return False
    q = (int.from_bytes(pub[1:33], "big"), int.from_bytes(pub[33:], "big"))
    rs = _der_ints(sig)
    if not _on_curve(q) or rs is None:
        return False
    r, s = rs
    if not (1 <= r < N and 1 <= s < N):
        return False
    e = int.from_bytes(hashlib.sha256(data).digest(), "big")
    w = pow(s, -1, N)
    pt = _add(_mul(e * w % N, G), _mul(r * w % N, q))
    return pt is not None and pt[0] % N == r
