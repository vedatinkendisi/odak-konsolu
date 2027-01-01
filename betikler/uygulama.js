/* Ana uygulama başlatıcısı ve üst araç çubuğu koordinasyon modülü */

(function () {
  'use strict';

  window.OdakKonsolu = window.OdakKonsolu || {};

  var uygulamaDurumu = null;
  var bildirimZamanlayici = null;

  var gunlukOzetMetin = null;
  var durumBildirim = null;
  var yedekIndirDugme = null;
  var yedekYukleDugme = null;
  var yedekDosyaGirdi = null;
  var sesDugme = null;
  var sesIkonAcik = null;
  var sesIkonKapali = null;
  var sesEtiket = null;

  /* Mevcut durumu döndürür */
  function durumGetir() {
    return uygulamaDurumu;
  }

  /* Değişiklik olduğunda veriyi kaydeder ve üst özeti yeniler */
  function degisiklikKaydet() {
    window.OdakKonsolu.depolama.veriyiKaydet(uygulamaDurumu);
    ustOzetiGuncelle();
  }

  /* Üst çubuktaki bugünün tarih ve odak özet bilgisini günceller */
  function ustOzetiGuncelle() {
    if (!gunlukOzetMetin) {
      return;
    }

    var bugunOzet = window.OdakKonsolu.telemetri.gunlukOzetGetir();
    var tarihParcalari = bugunOzet.tarihAnahtari.split('-');
    var bicimliTarih = tarihParcalari[2] + '.' + tarihParcalari[1] + '.' + tarihParcalari[0];

    gunlukOzetMetin.textContent =
      bicimliTarih + '  |  Bugün: ' +
      bugunOzet.tamamlananSeans + ' seans / ' +
      bugunOzet.toplamDakika + ' dk';
  }

  /* Üst çubukta kısa süreli durum mesajı gösterir */
  function durumMesajiGoster(metin, tur) {
    if (!durumBildirim) {
      return;
    }

    if (bildirimZamanlayici !== null) {
      window.clearTimeout(bildirimZamanlayici);
      bildirimZamanlayici = null;
    }

    durumBildirim.textContent = metin;
    durumBildirim.className = 'durum-bildirim';
    if (tur === 'basari' || tur === 'hata') {
      durumBildirim.classList.add(tur);
    }

    bildirimZamanlayici = window.setTimeout(function () {
      durumBildirim.classList.add('gizli');
      bildirimZamanlayici = null;
    }, 4000);
  }

  /* Ses düğmesinin metin ve simge görünümünü günceller */
  function sesDugmesiniGuncelle() {
    var acikMi = Boolean(uygulamaDurumu.sesAcik);
    window.OdakKonsolu.ses.sesDurumunuAyarla(acikMi);

    if (sesDugme) {
      sesDugme.setAttribute('aria-pressed', String(acikMi));
    }
    if (sesIkonAcik) {
      sesIkonAcik.classList.toggle('gizli', !acikMi);
    }
    if (sesIkonKapali) {
      sesIkonKapali.classList.toggle('gizli', acikMi);
    }
    if (sesEtiket) {
      sesEtiket.textContent = acikMi ? 'Ses Açık' : 'Ses Kapalı';
    }
  }

  /* JSON geri yükleme sonrası tüm alt modülleri senkronize eder */
  function tumEkraniYenile() {
    sesDugmesiniGuncelle();
    window.OdakKonsolu.gorevler.panoyuCiz();
    window.OdakKonsolu.sayac.veridenYenile();
    window.OdakKonsolu.sayac.aktifGorevBilgisiniGuncelle(window.OdakKonsolu.gorevler.aktifGoreviGetir());
    window.OdakKonsolu.telemetri.ekraniGuncelle();
    ustOzetiGuncelle();
  }

  /* Üst çubuk düğme olaylarını bağlar */
  function ustCubukOlaylariniBagla() {
    if (yedekIndirDugme) {
      yedekIndirDugme.addEventListener('click', function () {
        var dosyaAdi = window.OdakKonsolu.depolama.jsonDisaAktar(uygulamaDurumu);
        durumMesajiGoster('Yedek indirildi: ' + dosyaAdi, 'basari');
      });
    }

    if (yedekYukleDugme && yedekDosyaGirdi) {
      yedekYukleDugme.addEventListener('click', function () {
        yedekDosyaGirdi.value = '';
        yedekDosyaGirdi.click();
      });

      yedekDosyaGirdi.addEventListener('change', function () {
        var secilenDosya = yedekDosyaGirdi.files && yedekDosyaGirdi.files[0];
        if (!secilenDosya) {
          return;
        }

        window.OdakKonsolu.depolama.jsonDosyasiOku(
          secilenDosya,
          function (yeniVeri) {
            uygulamaDurumu = yeniVeri;
            window.OdakKonsolu.depolama.veriyiKaydet(uygulamaDurumu);
            tumEkraniYenile();
            durumMesajiGoster('Yedek başarıyla geri yüklendi.', 'basari');
          },
          function (hataMesaji) {
            durumMesajiGoster(hataMesaji, 'hata');
          }
        );
      });
    }

    if (sesDugme) {
      sesDugme.addEventListener('click', function () {
        uygulamaDurumu.sesAcik = !uygulamaDurumu.sesAcik;
        sesDugmesiniGuncelle();
        degisiklikKaydet();
        if (uygulamaDurumu.sesAcik) {
          window.OdakKonsolu.ses.baslatSesiCal();
        }
      });
    }
  }

  /* Odak bir yazı veya seçim alanında mı kontrol eder */
  function yaziAlaniOdaktaMi(hedef) {
    if (!hedef) {
      return false;
    }
    var etiket = hedef.tagName;
    if (etiket === 'INPUT' || etiket === 'TEXTAREA' || etiket === 'SELECT') {
      return true;
    }
    return Boolean(hedef.isContentEditable);
  }

  /* Odak bir etkileşimli düğme veya bağlantı öğesinde mi kontrol eder */
  function etkilesimliOgeOdaktaMi(hedef) {
    if (!hedef || typeof hedef.closest !== 'function') {
      return false;
    }
    return Boolean(hedef.closest('button, a, [role="link"], [role="button"]'));
  }

  /* Genel klavye kısayollarını bağlar: Space (Başlat/Duraklat), R (Sıfırla) */
  function klavyeKisayollariniBagla() {
    document.addEventListener('keydown', function (olay) {
      if (olay.ctrlKey || olay.altKey || olay.metaKey) {
        return;
      }
      if (yaziAlaniOdaktaMi(olay.target)) {
        return;
      }

      if (olay.code === 'Space' || olay.key === ' ') {
        if (etkilesimliOgeOdaktaMi(olay.target)) {
          return;
        }
        olay.preventDefault();
        window.OdakKonsolu.sayac.sayaciDegistir();
        return;
      }

      if (olay.key === 'r' || olay.key === 'R') {
        olay.preventDefault();
        window.OdakKonsolu.sayac.sayaciSifirla();
      }
    });
  }

  /* Uygulamayı DOM hazır olduğunda başlatır */
  function uygulamayiBaslat() {
    gunlukOzetMetin = document.getElementById('gunluk-ozet-metin');
    durumBildirim = document.getElementById('durum-bildirim');
    yedekIndirDugme = document.getElementById('yedek-indir-dugme');
    yedekYukleDugme = document.getElementById('yedek-yukle-dugme');
    yedekDosyaGirdi = document.getElementById('yedek-dosya-girdi');
    sesDugme = document.getElementById('ses-dugme');
    sesIkonAcik = document.getElementById('ses-ikon-acik');
    sesIkonKapali = document.getElementById('ses-ikon-kapali');
    sesEtiket = document.getElementById('ses-etiket');

    uygulamaDurumu = window.OdakKonsolu.depolama.veriyiYukle();

    sesDugmesiniGuncelle();
    ustCubukOlaylariniBagla();

    window.OdakKonsolu.telemetri.baslat({
      durumGetir: durumGetir,
      degisiklikBildir: degisiklikKaydet
    });

    window.OdakKonsolu.gorevler.baslat({
      durumGetir: durumGetir,
      degisiklikBildir: degisiklikKaydet,
      durumMesajiCagri: durumMesajiGoster,
      aktifGorevDegisti: function (aktifGorev) {
        window.OdakKonsolu.sayac.aktifGorevBilgisiniGuncelle(aktifGorev);
      }
    });

    window.OdakKonsolu.sayac.baslat({
      durumGetir: durumGetir,
      degisiklikBildir: degisiklikKaydet,
      durumMesajiCagri: durumMesajiGoster,
      odakTamamlandiCagri: function (tamamlananDakika) {
        window.OdakKonsolu.gorevler.aktifGorevSeansArtir();
        window.OdakKonsolu.telemetri.seansEkle(tamamlananDakika);
        durumMesajiGoster('Odak seansı tamamlandı (+' + tamamlananDakika + ' dk).', 'basari');
      }
    });

    window.OdakKonsolu.sayac.aktifGorevBilgisiniGuncelle(window.OdakKonsolu.gorevler.aktifGoreviGetir());
    klavyeKisayollariniBagla();
    ustOzetiGuncelle();
  }

  document.addEventListener('DOMContentLoaded', uygulamayiBaslat);

  window.OdakKonsolu.uygulama = {
    uygulamayiBaslat: uygulamayiBaslat,
    durumMesajiGoster: durumMesajiGoster
  };
})();
