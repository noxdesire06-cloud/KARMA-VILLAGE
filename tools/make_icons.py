"""Génère les icônes PNG 192/512 de la PWA (bibliothèque standard uniquement)."""
import struct, zlib, os

def png(size, path):
    rows = []
    for y in range(size):
        t = y / size
        bg = bytes([int(20+60*t), int(83+70*t), int(45-10*t), 255])
        row = bytearray(bg * size)
        def paint(x0, x1):
            x0, x1 = max(0,int(x0)), min(size,int(x1))
            row[x0*4:x1*4] = b"\xff\xff\xff\xff" * (x1-x0)
        if 0.2*size < y < 0.8*size:
            paint(0.28*size, 0.38*size)                      # barre verticale du K
            d = abs(y - 0.5*size)
            paint(0.38*size + d*0.9, 0.38*size + d*0.9 + 0.11*size)  # diagonales
        rows.append(b"\x00" + bytes(row))
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag+data) & 0xffffffff)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)) \
         + chunk(b"IDAT", zlib.compress(b"".join(rows), 9)) + chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "wb").write(data); print("écrit", path)

if __name__ == "__main__":
    png(192, "icons/icon-192.png"); png(512, "icons/icon-512.png")
