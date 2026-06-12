# Living Room 3D Configurator

Web interaktif 3D ruang tamu (living room) dengan fitur ganti material untuk
**kabinet**, **meja**, dan **kursi**. Dibangun dengan [Three.js](https://threejs.org/)
tanpa build step — semua tekstur (kayu, marmer, kain) digenerate secara
prosedural di browser, jadi tidak butuh file asset eksternal.

## Fitur

- 🛋️ Scene living room lengkap: kabinet TV, meja kopi, 2 kursi, sofa, karpet,
  jendela, lampu lantai, tanaman, dan lukisan dinding.
- 🎨 12 pilihan material: kayu (oak, walnut, mahoni), marmer (putih, hitam),
  kain (abu, hijau, navy), kulit, metal, putih matte, hitam glossy.
- 🖱️ Klik objek langsung di scene (raycasting) atau pilih lewat tab panel —
  objek terpilih berkedip oranye sebentar sebagai penanda.
- 📷 Kamera orbit: drag untuk memutar, scroll untuk zoom, klik kanan untuk geser.
- 💡 Pencahayaan realistis: sinar matahari dari jendela, lampu plafon, lampu
  lantai, soft shadows, dan ACES tone mapping.
- ↺ Tombol reset untuk mengembalikan semua material ke default.

## Menjalankan

Karena memakai ES modules, jalankan lewat HTTP server lokal (bukan `file://`):

```bash
# salah satu dari:
npx serve .
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000` (atau port yang ditampilkan).

> Three.js (v0.160.0) dimuat dari CDN jsdelivr, jadi butuh koneksi internet
> saat membuka halaman. Untuk pemakaian offline, download `three.module.js`
> dan folder `examples/jsm/` lalu arahkan import map di `index.html` ke
> file lokal.

## Struktur

| File | Isi |
| --- | --- |
| `index.html` | Layout halaman, panel UI, import map Three.js |
| `style.css` | Styling panel, swatch material, responsive layout |
| `main.js` | Scene 3D, generator tekstur prosedural, logika ganti material |

## Cara kerja ganti material

Setiap mesh furnitur yang bisa diganti diberi flag `userData.swap` dan
`userData.category` (`kabinet` / `meja` / `kursi`). Saat swatch diklik,
`applyMaterial()` menelusuri group kategori tersebut dan mengganti
`mesh.material` dengan instance material dari library — tiap kategori memakai
clone materialnya sendiri supaya efek highlight tidak bocor antar objek.
