from pathlib import Path
import zipfile, struct, warnings, stat, sys
p=Path("zip-fixtures");p.mkdir(exist_ok=True)
def make(name, entries, compression=zipfile.ZIP_DEFLATED):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        with zipfile.ZipFile(p/(name+".zip"), "w", compression=compression) as z:
            for k,v in entries:z.writestr(k,v)
make("deflated",[("index.html","<h1>Portable café</h1>"),("css/theme.css","body {color: green;}"),("empty/","")])
make("traversal",[("../outside.txt","bad")])
make("duplicate",[("index.html","1"),("index.html","2")])
make("case-collision",[("index.html","1"),("INDEX.HTML","2")])
make("binary",[("picture.png",b"\x89PNG")])
z=zipfile.ZipInfo("link.txt");z.create_system=3;z.external_attr=(stat.S_IFLNK|0o777)<<16
make("symlink",[(z,"target.txt")])
make("oversize",[("huge.txt","x"*1000001)])
make("bad-utf8",[("index.html",b"\xff\xfe")])
make("file-folder",[("folder.txt","x"),("folder.txt/index.html","y")])
make("too-many",[(f"file{i}.txt","") for i in range(201)])
make("bad-crc",[("index.html","hello")],zipfile.ZIP_STORED)
b=bytearray((p/"bad-crc.zip").read_bytes());n,x=struct.unpack_from("<HH",b,26);b[30+n+x]^=1;(p/"bad-crc.zip").write_bytes(b)
make("bad-local",[("index.html","hello")]);b=bytearray((p/"bad-local.zip").read_bytes());b[30]^=1;(p/"bad-local.zip").write_bytes(b)
make("encrypted",[("index.html","hello")]);b=bytearray((p/"encrypted.zip").read_bytes());c=b.index(b"PK\x01\x02");struct.pack_into("<H",b,c+8,struct.unpack_from("<H",b,c+8)[0]|1);(p/"encrypted.zip").write_bytes(b)
if "--verify-export" in sys.argv:
    with zipfile.ZipFile("zip-roundtrip.zip") as z:
        assert z.testzip() is None
        assert z.read("index.html").decode()=="<!doctype html>\n<h1>Portable café</h1>"
        assert z.read("css/style.css")==b"body {color: red;}\r\n"
        assert z.getinfo("empty/").is_dir()
        print("Independent Python ZIP extraction and source-byte verification passed")
