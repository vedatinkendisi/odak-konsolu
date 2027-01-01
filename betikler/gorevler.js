/* Üç sütunlu görev panosu ve aktif odak görevi yönetim modülü */

(function () {
  'use strict';

  window.OdakKonsolu = window.OdakKonsolu || {};

  var SUTUN_SIRASI = ['yapilacak', 'devam', 'tamamlandi'];
  var ONCELIK_ETIKETLERI = {
    yuksek: 'Yüksek',
    orta: 'Orta',
    dusuk: 'Düşük'
  };

  var durumGetir = null;
  var degisiklikBildir = null;
  var aktifGorevDegisti = null;
  var durumMesajiCagri = null;

  var gorevFormu = null;
  var baslikGirdi = null;
  var etiketGirdi = null;
  var oncelikSecim = null;
  var listeAlanlari = {};
  var sayacAlanlari = {};

  /* Modülü başlatır ve form olaylarını bağlar */
  function baslat(secenekler) {
    durumGetir = secenekler.durumGetir;
    degisiklikBildir = secenekler.degisiklikBildir;
    aktifGorevDegisti = secenekler.aktifGorevDegisti;
    durumMesajiCagri = secenekler.durumMesajiCagri;

    gorevFormu = document.getElementById('gorev-formu');
    baslikGirdi = document.getElementById('gorev-baslik-girdi');
    etiketGirdi = document.getElementById('gorev-etiket-girdi');
    oncelikSecim = document.getElementById('gorev-oncelik-secim');

    listeAlanlari = {
      yapilacak: document.getElementById('liste-yapilacak'),
      devam: document.getElementById('liste-devam'),
      tamamlandi: document.getElementById('liste-tamamlandi')
    };

    sayacAlanlari = {
      yapilacak: document.getElementById('sayac-yapilacak'),
      devam: document.getElementById('sayac-devam'),
      tamamlandi: document.getElementById('sayac-tamamlandi')
    };

    if (gorevFormu) {
      gorevFormu.addEventListener('submit', function (olay) {
        olay.preventDefault();
        var baslik = baslikGirdi.value.trim();
        if (!baslik) {
          if (typeof durumMesajiCagri === 'function') {
            durumMesajiCagri('Görev başlığı boş bırakılamaz.', 'hata');
          }
          baslikGirdi.focus();
          return;
        }
        var etiket = etiketGirdi.value.trim();
        var oncelik = oncelikSecim.value;

        gorevEkle(baslik, etiket, oncelik);
        baslikGirdi.value = '';
        etiketGirdi.value = '';
        oncelikSecim.value = 'orta';
        baslikGirdi.focus();
      });
    }

    panoyuCiz();
  }

  /* Yeni görev kaydı oluşturur ve Yapılacak sütununa ekler */
  function gorevEkle(baslik, etiket, oncelik) {
    var temizBaslik = typeof baslik === 'string' ? baslik.trim() : '';
    if (!temizBaslik) {
      return;
    }

    var durum = durumGetir();
    var yeniGorev = {
      id: 'grv-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      baslik: temizBaslik.slice(0, 120),
      etiket: (etiket || '').trim().slice(0, 24),
      oncelik: ONCELIK_ETIKETLERI[oncelik] ? oncelik : 'orta',
      durum: 'yapilacak',
      odakSeansi: 0,
      olusturmaTarihi: new Date().toISOString()
    };

    durum.gorevListesi.unshift(yeniGorev);
    panoyuCiz();
    degisiklikBildir();
  }

  /* Görevi sütunlar arasında bir adım geri veya ileri taşır */
  function gorevTasi(gorevId, yon) {
    var durum = durumGetir();
    var gorev = goreviBul(durum.gorevListesi, gorevId);
    if (!gorev) {
      return;
    }

    var mevcutIndeks = SUTUN_SIRASI.indexOf(gorev.durum);
    var hedefIndeks = yon === 'onceki' ? mevcutIndeks - 1 : mevcutIndeks + 1;

    if (hedefIndeks < 0 || hedefIndeks >= SUTUN_SIRASI.length) {
      return;
    }

    gorev.durum = SUTUN_SIRASI[hedefIndeks];
    panoyuCiz();
    degisiklikBildir();
  }

  /* Görevi listeden siler; aktif odak göreviyse seçimi temizler */
  function gorevSil(gorevId) {
    var durum = durumGetir();
    var yeniListe = [];
    var i;

    for (i = 0; i < durum.gorevListesi.length; i += 1) {
      if (durum.gorevListesi[i].id !== gorevId) {
        yeniListe.push(durum.gorevListesi[i]);
      }
    }

    durum.gorevListesi = yeniListe;

    if (durum.aktifGorevId === gorevId) {
      durum.aktifGorevId = null;
      if (typeof aktifGorevDegisti === 'function') {
        aktifGorevDegisti(null);
      }
    }

    panoyuCiz();
    degisiklikBildir();
  }

  /* Seçilen görevi sayaç için Aktif Odak Görevi olarak bağlar */
  function aktifGorevSec(gorevId) {
    var durum = durumGetir();
    if (durum.aktifGorevId === gorevId) {
      durum.aktifGorevId = null;
    } else {
      var bulunan = goreviBul(durum.gorevListesi, gorevId);
      durum.aktifGorevId = bulunan ? bulunan.id : null;
    }

    panoyuCiz();
    if (typeof aktifGorevDegisti === 'function') {
      aktifGorevDegisti(aktifGoreviGetir());
    }
    degisiklikBildir();
  }

  /* Aktif odak görevi nesnesini döndürür */
  function aktifGoreviGetir() {
    var durum = durumGetir();
    if (!durum.aktifGorevId) {
      return null;
    }
    return goreviBul(durum.gorevListesi, durum.aktifGorevId);
  }

  /* Odak seansı tamamlandığında bağlı aktif görevin seans sayısını artırır */
  function aktifGorevSeansArtir() {
    var aktif = aktifGoreviGetir();
    if (!aktif) {
      return;
    }
    aktif.odakSeansi = (aktif.odakSeansi || 0) + 1;
    panoyuCiz();
  }

  /* Görev listesinden id ile kayıt bulur */
  function goreviBul(liste, gorevId) {
    var i;
    for (i = 0; i < liste.length; i += 1) {
      if (liste[i].id === gorevId) {
        return liste[i];
      }
    }
    return null;
  }

  /* İnce çizgili sade SVG ikon üreticisi */
  function simgeHtmlOlustur(tur) {
    if (tur === 'sol') {
      return '<svg class="simge" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
    }
    if (tur === 'sag') {
      return '<svg class="simge" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>';
    }
    if (tur === 'sil') {
      return '<svg class="simge" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>';
    }
    return '';
  }

  /* Tek bir görev kartı DOM elemanını oluşturur */
  function gorevKartiOlustur(gorev, aktifMi) {
    var kart = document.createElement('article');
    kart.className = 'gorev-karti';
    if (aktifMi) {
      kart.classList.add('aktif-odak');
    }
    if (gorev.durum === 'tamamlandi') {
      kart.classList.add('tamamlandi-kart');
    }

    var ustSatir = document.createElement('div');
    ustSatir.className = 'gorev-ust-satir';

    var baslik = document.createElement('div');
    baslik.className = 'gorev-baslik';
    baslik.textContent = gorev.baslik;
    ustSatir.appendChild(baslik);
    kart.appendChild(ustSatir);

    var metaSatir = document.createElement('div');
    metaSatir.className = 'gorev-meta-satir';

    var oncelikRozet = document.createElement('span');
    oncelikRozet.className = 'gorev-rozet oncelik-' + gorev.oncelik;
    oncelikRozet.textContent = ONCELIK_ETIKETLERI[gorev.oncelik] || 'Orta';
    metaSatir.appendChild(oncelikRozet);

    if (gorev.etiket) {
      var etiketRozet = document.createElement('span');
      etiketRozet.className = 'gorev-rozet';
      etiketRozet.textContent = gorev.etiket;
      metaSatir.appendChild(etiketRozet);
    }

    if (gorev.odakSeansi > 0) {
      var seansRozet = document.createElement('span');
      seansRozet.className = 'seans-sayisi-rozet';
      seansRozet.textContent = gorev.odakSeansi + ' seans';
      metaSatir.appendChild(seansRozet);
    }

    kart.appendChild(metaSatir);

    /* Alt işlem satırı: aktif odak seçimi, taşıma ve silme */
    var islemSatir = document.createElement('div');
    islemSatir.className = 'gorev-islem-satir';

    var odakDugme = document.createElement('button');
    odakDugme.type = 'button';
    odakDugme.className = 'dugme dugme-ikincil odak-sec-dugme' + (aktifMi ? ' secili' : '');
    odakDugme.textContent = aktifMi ? 'Aktif Odak' : 'Odakla';
    odakDugme.title = aktifMi ? 'Aktif odak seçimini kaldır' : 'Bu görevi sayaca bağla';
    odakDugme.addEventListener('click', function () {
      aktifGorevSec(gorev.id);
    });
    islemSatir.appendChild(odakDugme);

    var sagGrup = document.createElement('div');
    sagGrup.className = 'gorev-islem-grup';

    var sutunIndeks = SUTUN_SIRASI.indexOf(gorev.durum);

    var geriDugme = document.createElement('button');
    geriDugme.type = 'button';
    geriDugme.className = 'dugme dugme-ikincil dugme-simge';
    geriDugme.innerHTML = simgeHtmlOlustur('sol');
    geriDugme.title = 'Önceki sütuna taşı';
    geriDugme.setAttribute('aria-label', 'Önceki sütuna taşı');
    geriDugme.disabled = sutunIndeks <= 0;
    geriDugme.addEventListener('click', function () {
      gorevTasi(gorev.id, 'onceki');
    });
    sagGrup.appendChild(geriDugme);

    var ileriDugme = document.createElement('button');
    ileriDugme.type = 'button';
    ileriDugme.className = 'dugme dugme-ikincil dugme-simge';
    ileriDugme.innerHTML = simgeHtmlOlustur('sag');
    ileriDugme.title = 'Sonraki sütuna taşı';
    ileriDugme.setAttribute('aria-label', 'Sonraki sütuna taşı');
    ileriDugme.disabled = sutunIndeks >= SUTUN_SIRASI.length - 1;
    ileriDugme.addEventListener('click', function () {
      gorevTasi(gorev.id, 'sonraki');
    });
    sagGrup.appendChild(ileriDugme);

    var silDugme = document.createElement('button');
    silDugme.type = 'button';
    silDugme.className = 'dugme dugme-ikincil dugme-simge dugme-tehlike';
    silDugme.innerHTML = simgeHtmlOlustur('sil');
    silDugme.title = 'Görevi sil';
    silDugme.setAttribute('aria-label', 'Görevi sil');
    silDugme.addEventListener('click', function () {
      gorevSil(gorev.id);
    });
    sagGrup.appendChild(silDugme);

    islemSatir.appendChild(sagGrup);
    kart.appendChild(islemSatir);

    return kart;
  }

  /* Tüm sütunları ve sayaç rozetlerini güncel duruma göre yeniden çizer */
  function panoyuCiz() {
    if (!durumGetir) {
      return;
    }

    var durum = durumGetir();
    var gruplar = {
      yapilacak: [],
      devam: [],
      tamamlandi: []
    };

    var i;
    for (i = 0; i < durum.gorevListesi.length; i += 1) {
      var gorev = durum.gorevListesi[i];
      if (gruplar[gorev.durum]) {
        gruplar[gorev.durum].push(gorev);
      } else {
        gruplar.yapilacak.push(gorev);
      }
    }

    SUTUN_SIRASI.forEach(function (sutunAdi) {
      var kapsayici = listeAlanlari[sutunAdi];
      var sayac = sayacAlanlari[sutunAdi];
      var ogeler = gruplar[sutunAdi];

      if (sayac) {
        sayac.textContent = String(ogeler.length);
      }

      if (!kapsayici) {
        return;
      }

      kapsayici.innerHTML = '';

      if (ogeler.length === 0) {
        var bosMesaj = document.createElement('div');
        bosMesaj.className = 'bos-sutun-mesaj';
        bosMesaj.textContent = 'Görev bulunmuyor';
        kapsayici.appendChild(bosMesaj);
        return;
      }

      ogeler.forEach(function (gorev) {
        var aktifMi = durum.aktifGorevId === gorev.id;
        kapsayici.appendChild(gorevKartiOlustur(gorev, aktifMi));
      });
    });
  }

  window.OdakKonsolu.gorevler = {
    baslat: baslat,
    gorevEkle: gorevEkle,
    gorevTasi: gorevTasi,
    gorevSil: gorevSil,
    aktifGorevSec: aktifGorevSec,
    aktifGoreviGetir: aktifGoreviGetir,
    aktifGorevSeansArtir: aktifGorevSeansArtir,
    panoyuCiz: panoyuCiz
  };
})();
