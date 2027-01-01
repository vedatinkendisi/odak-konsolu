/* Günlük odak telemetrisi ve son 7 günlük saf SVG bar grafiği modülü */

(function () {
  'use strict';

  window.OdakKonsolu = window.OdakKonsolu || {};

  var GUN_KISA_ADLARI = ['Paz', 'Pzt', 'Sal', 'Çar', 'Prş', 'Cum', 'Cmt'];
  var SVG_AD_ALANI = 'http://www.w3.org/2000/svg';

  var durumGetir = null;
  var degisiklikBildir = null;

  var seansDegerAlani = null;
  var dakikaDegerAlani = null;
  var ortalamaDegerAlani = null;
  var grafikKapsayici = null;
  var grafikIpucu = null;

  /* Modülü DOM elemanları ve durum erişicileri ile başlatır */
  function baslat(secenekler) {
    durumGetir = secenekler.durumGetir;
    degisiklikBildir = secenekler.degisiklikBildir;

    seansDegerAlani = document.getElementById('telemetri-seans-deger');
    dakikaDegerAlani = document.getElementById('telemetri-dakika-deger');
    ortalamaDegerAlani = document.getElementById('telemetri-ortalama-deger');
    grafikKapsayici = document.getElementById('grafik-kapsayici');
    grafikIpucu = document.getElementById('grafik-ipucu');

    ekraniGuncelle();
  }

  /* Tamamlanan bir odak seansını bugünün telemetri kaydına ekler */
  function seansEkle(dakika) {
    var durum = durumGetir();
    var bugunAnahtar = window.OdakKonsolu.depolama.bugunAnahtariGetir();
    var mevcut = durum.telemetriKayitlari[bugunAnahtar];

    if (!mevcut) {
      mevcut = {
        tamamlananSeans: 0,
        toplamDakika: 0
      };
      durum.telemetriKayitlari[bugunAnahtar] = mevcut;
    }

    mevcut.tamamlananSeans += 1;
    mevcut.toplamDakika += Math.max(1, Math.round(dakika));

    ekraniGuncelle();
    if (typeof degisiklikBildir === 'function') {
      degisiklikBildir();
    }
  }

  /* Belirli bir günün (varsayılan bugün) özet istatistiklerini döndürür */
  function gunlukOzetGetir(tarihAnahtari) {
    var durum = durumGetir();
    var hedefAnahtar = tarihAnahtari || window.OdakKonsolu.depolama.bugunAnahtariGetir();
    var kayit = durum.telemetriKayitlari[hedefAnahtar] || { tamamlananSeans: 0, toplamDakika: 0 };
    var ortalamaDakika = kayit.tamamlananSeans > 0
      ? Math.round(kayit.toplamDakika / kayit.tamamlananSeans)
      : 0;

    return {
      tarihAnahtari: hedefAnahtar,
      tamamlananSeans: kayit.tamamlananSeans,
      toplamDakika: kayit.toplamDakika,
      ortalamaDakika: ortalamaDakika
    };
  }

  /* Bugün dahil son 7 günün kronolojik veri dizisini hazırlar */
  function sonYediGunVerisiGetir() {
    var durum = durumGetir();
    var depolama = window.OdakKonsolu.depolama;
    var bugun = new Date();
    var liste = [];
    var fark;

    for (fark = 6; fark >= 0; fark -= 1) {
      var gun = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - fark);
      var anahtar = depolama.tarihAnahtariOlustur(gun);
      var kayit = durum.telemetriKayitlari[anahtar] || { tamamlananSeans: 0, toplamDakika: 0 };

      liste.push({
        tarihAnahtari: anahtar,
        gunAdi: GUN_KISA_ADLARI[gun.getDay()],
        gunAy: (gun.getDate() < 10 ? '0' : '') + gun.getDate() + '.' + ((gun.getMonth() + 1) < 10 ? '0' : '') + (gun.getMonth() + 1),
        tamamlananSeans: kayit.tamamlananSeans,
        toplamDakika: kayit.toplamDakika,
        bugunMu: fark === 0
      });
    }

    return liste;
  }

  /* SVG elemanı oluşturma yardımcısı */
  function svgElemaniOlustur(etiket, nitelikler) {
    var eleman = document.createElementNS(SVG_AD_ALANI, etiket);
    var anahtarlar = Object.keys(nitelikler || {});
    var i;
    for (i = 0; i < anahtarlar.length; i += 1) {
      eleman.setAttribute(anahtarlar[i], String(nitelikler[anahtarlar[i]]));
    }
    return eleman;
  }

  /* Grafik ipucu kutusunu konumlandırıp gösterir */
  function ipucuGoster(gunVerisi, olay) {
    if (!grafikIpucu || !grafikKapsayici) {
      return;
    }

    grafikIpucu.textContent =
      gunVerisi.gunAy + ' (' + gunVerisi.gunAdi + '): ' +
      gunVerisi.toplamDakika + ' dk / ' + gunVerisi.tamamlananSeans + ' seans';
    grafikIpucu.classList.remove('gizli');

    var alanKutusu = grafikKapsayici.parentElement.getBoundingClientRect();
    var solKonum = 12;
    var ustKonum = 8;

    if (olay && typeof olay.clientX === 'number') {
      solKonum = olay.clientX - alanKutusu.left + 10;
      ustKonum = olay.clientY - alanKutusu.top - 34;
    } else if (olay && olay.target) {
      var hedefKutusu = olay.target.getBoundingClientRect();
      solKonum = hedefKutusu.left - alanKutusu.left;
      ustKonum = hedefKutusu.top - alanKutusu.top - 32;
    }

    var ipucuGenislik = grafikIpucu.offsetWidth || 160;
    if (solKonum + ipucuGenislik > alanKutusu.width - 8) {
      solKonum = alanKutusu.width - ipucuGenislik - 8;
    }
    if (solKonum < 8) {
      solKonum = 8;
    }
    if (ustKonum < 6) {
      ustKonum = 6;
    }

    grafikIpucu.style.left = solKonum + 'px';
    grafikIpucu.style.top = ustKonum + 'px';
  }

  /* Grafik ipucu kutusunu gizler */
  function ipucuGizle() {
    if (grafikIpucu) {
      grafikIpucu.classList.add('gizli');
    }
  }

  /* Son 7 günlük odak dakikalarını saf SVG bar grafiği olarak çizer */
  function grafigiCiz(yediGunVerisi) {
    if (!grafikKapsayici) {
      return;
    }

    grafikKapsayici.innerHTML = '';

    var genislik = 360;
    var yukseklik = 148;
    var ustBosluk = 14;
    var altBosluk = 24;
    var solBosluk = 32;
    var sagBosluk = 10;
    var cizimGenislik = genislik - solBosluk - sagBosluk;
    var cizimYukseklik = yukseklik - ustBosluk - altBosluk;

    var enYuksekDakika = 0;
    var i;
    for (i = 0; i < yediGunVerisi.length; i += 1) {
      if (yediGunVerisi[i].toplamDakika > enYuksekDakika) {
        enYuksekDakika = yediGunVerisi[i].toplamDakika;
      }
    }

    /* Tavan değeri en az 60 dk veya en yüksek değerin 25'lik katı yapılır */
    var tavanDeger = enYuksekDakika <= 50 ? 60 : Math.ceil(enYuksekDakika / 25) * 25;

    var svg = svgElemaniOlustur('svg', {
      'class': 'grafik-svg',
      viewBox: '0 0 ' + genislik + ' ' + yukseklik,
      role: 'img',
      'aria-label': 'Son 7 günlük odak dakikaları grafiği'
    });

    /* Yatay kılavuz çizgileri ve Y ekseni değerleri (0, orta, tavan) */
    var adimlar = [0, 0.5, 1];
    for (i = 0; i < adimlar.length; i += 1) {
      var oran = adimlar[i];
      var yKonum = ustBosluk + cizimYukseklik * (1 - oran);
      var etiketDeger = Math.round(tavanDeger * oran);

      svg.appendChild(svgElemaniOlustur('line', {
        'class': 'grafik-izgara-cizgi',
        x1: solBosluk,
        y1: yKonum,
        x2: genislik - sagBosluk,
        y2: yKonum
      }));

      var yYazi = svgElemaniOlustur('text', {
        'class': 'grafik-eksen-yazi',
        x: solBosluk - 6,
        y: yKonum + 3,
        'text-anchor': 'end'
      });
      yYazi.textContent = String(etiketDeger);
      svg.appendChild(yYazi);
    }

    /* 7 gün için sütun çubukları ve X ekseni gün etiketleri */
    var sutunAralik = cizimGenislik / yediGunVerisi.length;
    var cubukGenislik = Math.min(26, Math.floor(sutunAralik * 0.55));

    yediGunVerisi.forEach(function (gunVerisi, indeks) {
      var merkezX = solBosluk + sutunAralik * indeks + sutunAralik / 2;
      var cubukX = merkezX - cubukGenislik / 2;
      var hamYukseklik = (gunVerisi.toplamDakika / tavanDeger) * cizimYukseklik;
      var cubukYukseklik = gunVerisi.toplamDakika > 0 ? Math.max(4, hamYukseklik) : 2;
      var cubukY = ustBosluk + cizimYukseklik - cubukYukseklik;

      var cubuk = svgElemaniOlustur('rect', {
        'class': 'grafik-cubuk' + (gunVerisi.bugunMu ? ' bugun' : ''),
        x: cubukX,
        y: cubukY,
        width: cubukGenislik,
        height: cubukYukseklik,
        rx: 2,
        tabindex: '0',
        'aria-label': gunVerisi.gunAy + ' ' + gunVerisi.toplamDakika + ' dakika, ' + gunVerisi.tamamlananSeans + ' seans'
      });

      cubuk.addEventListener('mouseenter', function (olay) {
        ipucuGoster(gunVerisi, olay);
      });
      cubuk.addEventListener('mousemove', function (olay) {
        ipucuGoster(gunVerisi, olay);
      });
      cubuk.addEventListener('mouseleave', ipucuGizle);
      cubuk.addEventListener('focus', function (olay) {
        ipucuGoster(gunVerisi, olay);
      });
      cubuk.addEventListener('blur', ipucuGizle);

      svg.appendChild(cubuk);

      var xYazi = svgElemaniOlustur('text', {
        'class': 'grafik-eksen-yazi',
        x: merkezX,
        y: yukseklik - 6,
        'text-anchor': 'middle'
      });
      xYazi.textContent = gunVerisi.gunAdi;
      svg.appendChild(xYazi);
    });

    grafikKapsayici.appendChild(svg);
  }

  /* Özet kartları ve 7 günlük grafiği yeniden çizer */
  function ekraniGuncelle() {
    if (!durumGetir) {
      return;
    }

    var bugunOzet = gunlukOzetGetir();

    if (seansDegerAlani) {
      seansDegerAlani.textContent = String(bugunOzet.tamamlananSeans);
    }
    if (dakikaDegerAlani) {
      dakikaDegerAlani.textContent = bugunOzet.toplamDakika + ' dk';
    }
    if (ortalamaDegerAlani) {
      ortalamaDegerAlani.textContent = bugunOzet.ortalamaDakika + ' dk';
    }

    grafigiCiz(sonYediGunVerisiGetir());
  }

  window.OdakKonsolu.telemetri = {
    baslat: baslat,
    seansEkle: seansEkle,
    gunlukOzetGetir: gunlukOzetGetir,
    sonYediGunVerisiGetir: sonYediGunVerisiGetir,
    ekraniGuncelle: ekraniGuncelle
  };
})();
