# Odak Konsolu / Focus Console

Sıfır kurulumla doğrudan tarayıcıda çalışan; görev panosu, derin çalışma (Pomodoro) sayacı, Web Audio API tabanlı sentetik sesli uyarı ve günlük odak telemetrisi grafiğini tek ekranda birleştiren geliştirici çalışma aracı.

**Canlı Demo:** https://vedatinkendisi.github.io/odak-konsolu/

## Özet

Odak Konsolu, harici kütüphane, framework, derleme adımı veya CDN bağlantısı olmadan saf HTML5, CSS3 ve Vanilla JavaScript ile geliştirilmiş bir web uygulamasıdır. Tüm betikler `window.OdakKonsolu` ortak ad alanı altında çalışır; bu sayede proje yerel dosya sisteminden doğrudan `index.html` açılarak veya basit bir yerel sunucu üzerinden sorunsuz kullanılabilir.

## Temel Özellikler

- **Üç Sütunlu Görev Panosu**: Yapılacak, Devam Ediyor ve Tamamlandı sütunları; başlık, kısa etiket ve öncelik (`Yüksek`, `Orta`, `Düşük`) desteği; sütunlar arası ileri/geri taşıma, silme ve görevi Aktif Odak Görevi olarak sayaca bağlama.
- **Derin Çalışma Sayacı**: Odak (25 dk), Kısa Mola (5 dk) ve Uzun Mola (15 dk) modları; özelleştirilebilir ve kalıcı süre ayarları; Başlat, Duraklat, Sıfırla ve Atla kontrolleri; sayaç çalışırken tarayıcı sekme başlığında (`24:15 - Odak Konsolu`) kalan süre gösterimi.
- **Klavye Kısayolları**: Metin alanları ve etkileşimli düğmeler dışında `Space` ile sayacı başlatma/duraklatma, `R` ile sayacı sıfırlama.
- **Sentetik Sesli Uyarı**: Web Audio API (`AudioContext`, `OscillatorNode`, `GainNode`) ile harici ses dosyası gerektirmeden başlatma, odak seansı bitişi ve mola bitişi bildirim tonları.
- **Günlük Telemetri ve 7 Günlük Grafik**: Bugün tamamlanan seans sayısı, toplam odak süresi, ortalama seans süresi ve üzerine gelindiğinde gün bazlı değer gösteren saf SVG bar grafiği.
- **Yerel Kalıcılık ve JSON Yedekleme**: Tüm veriler `localStorage` üzerinde tek anahtarda (`odak_konsolu_veri_v1`) saklanır; tarih damgalı JSON dosyası olarak dışa aktarılabilir ve şema doğrulamasıyla geri yüklenebilir.

## Kullanılan Teknolojiler

- **HTML5**: Semantik sayfa yapısı ve inline SVG simgeler.
- **CSS3**: Karbon-koyu tema değişkenleri, CSS Grid ve Flexbox tabanlı tek ekran yerleşim, `tabular-nums` monospace sayaç tipografisi.
- **Vanilla JavaScript (ES5/ES6 uyumlu)**: Harici bağımlılık ve ES module gerektirmeyen modüler yapı (`window.OdakKonsolu`).
- **Tarayıcı API'leri**: Web Audio API, LocalStorage API, FileReader ve Blob API.

## Klasör Yapısı

```text
odak-konsolu/
|-- .gitignore
|-- index.html
|-- README.md
|-- tanitim-odak-konsolu.mp4
|-- stiller/
|   |-- temel.css
|   |-- yerlesim.css
|   `-- bilesenler.css
`-- betikler/
    |-- depolama.js
    |-- ses.js
    |-- telemetri.js
    |-- gorevler.js
    |-- sayac.js
    `-- uygulama.js
```

## Çalıştırma Adımları

### Yöntem 1: Doğrudan Tarayıcıda Açma (Sıfır Kurulum)
1. Proje klasörünü bilgisayarınıza indirin veya kopyalayın.
2. `index.html` dosyasına çift tıklayarak modern bir web tarayıcısında (Chrome, Edge, Firefox veya Safari) açın.

### Yöntem 2: Yerel Sunucu ile Açma (İsteğe Bağlı)
1. Terminalde proje kök dizinine geçin.
2. Herhangi bir basit statik sunucu başlatın (örneğin Python yüklüyse):
   ```bash
   python -m http.server 5500
   ```
3. Tarayıcıda `http://localhost:5500` adresini açın.
