/* Derin çalışma (Pomodoro) sayacı ve süre özelleştirme modülü */

(function () {
  'use strict';

  window.OdakKonsolu = window.OdakKonsolu || {};

  var MOD_ETIKETLERI = {
    odak: 'ODAK',
    kisaMola: 'KISA MOLA',
    uzunMola: 'UZUN MOLA'
  };

  var durumGetir = null;
  var degisiklikBildir = null;
  var odakTamamlandiCagri = null;
  var durumMesajiCagri = null;

  var aktifMod = 'odak';
  var toplamSaniye = 25 * 60;
  var kalanSaniye = 25 * 60;
  var calisiyorMu = false;
  var bitisZamani = 0;
  var zamanlayiciId = null;
  var ardisikOdakSayaci = 0;

  var modDugmeleri = [];
  var zamanAlani = null;
  var durumEtiketAlani = null;
  var ilerlemeDolgu = null;
  var aktifGorevAlani = null;
  var baslatDugme = null;
  var duraklatDugme = null;
  var sifirlaDugme = null;
  var atlaDugme = null;
  var ayarAcDugme = null;
  var ayarPaneli = null;
  var ayarOdakGirdi = null;
  var ayarKisaGirdi = null;
  var ayarUzunGirdi = null;

  /* Seçili modun ayarlanan dakikasını döndürür */
  function modDakikasiniGetir(mod) {
    var ayarlar = durumGetir().sayacAyarlari;
    if (mod === 'kisaMola') {
      return ayarlar.kisaMolaDakika;
    }
    if (mod === 'uzunMola') {
      return ayarlar.uzunMolaDakika;
    }
    return ayarlar.odakDakika;
  }

  /* Saniye değerini DD:SS biçimine çevirir */
  function sureBicimlendir(saniye) {
    var guvenli = Math.max(0, Math.floor(saniye));
    var dakika = Math.floor(guvenli / 60);
    var kalan = guvenli % 60;
    var dakikaMetin = dakika < 10 ? '0' + dakika : String(dakika);
    var saniyeMetin = kalan < 10 ? '0' + kalan : String(kalan);
    return dakikaMetin + ':' + saniyeMetin;
  }

  /* Modülü başlatır ve olay dinleyicilerini bağlar */
  function baslat(secenekler) {
    durumGetir = secenekler.durumGetir;
    degisiklikBildir = secenekler.degisiklikBildir;
    odakTamamlandiCagri = secenekler.odakTamamlandiCagri;
    durumMesajiCagri = secenekler.durumMesajiCagri;

    modDugmeleri = Array.prototype.slice.call(document.querySelectorAll('#mod-secici .mod-dugme'));
    zamanAlani = document.getElementById('sayac-zaman');
    durumEtiketAlani = document.getElementById('sayac-durum-etiket');
    ilerlemeDolgu = document.getElementById('ilerleme-dolgu');
    aktifGorevAlani = document.getElementById('aktif-gorev-adi');
    baslatDugme = document.getElementById('sayac-baslat-dugme');
    duraklatDugme = document.getElementById('sayac-duraklat-dugme');
    sifirlaDugme = document.getElementById('sayac-sifirla-dugme');
    atlaDugme = document.getElementById('sayac-atla-dugme');
    ayarAcDugme = document.getElementById('ayar-ac-dugme');
    ayarPaneli = document.getElementById('sayac-ayar-paneli');
    ayarOdakGirdi = document.getElementById('ayar-odak-girdi');
    ayarKisaGirdi = document.getElementById('ayar-kisa-girdi');
    ayarUzunGirdi = document.getElementById('ayar-uzun-girdi');

    modDugmeleri.forEach(function (dugme) {
      dugme.addEventListener('click', function () {
        modDegistir(dugme.getAttribute('data-mod'));
      });
    });

    if (baslatDugme) {
      baslatDugme.addEventListener('click', sayaciBaslat);
    }
    if (duraklatDugme) {
      duraklatDugme.addEventListener('click', sayaciDuraklat);
    }
    if (sifirlaDugme) {
      sifirlaDugme.addEventListener('click', sayaciSifirla);
    }
    if (atlaDugme) {
      atlaDugme.addEventListener('click', seansiAtla);
    }

    if (ayarAcDugme && ayarPaneli) {
      ayarAcDugme.addEventListener('click', function () {
        var gizliMi = ayarPaneli.classList.toggle('gizli');
        ayarAcDugme.setAttribute('aria-expanded', String(!gizliMi));
      });
    }

    if (ayarPaneli) {
      ayarPaneli.addEventListener('submit', function (olay) {
        olay.preventDefault();
        ayarlariKaydet(ayarOdakGirdi.value, ayarKisaGirdi.value, ayarUzunGirdi.value);
      });
    }

    ayarGirdileriniSenkronla();
    toplamSaniye = modDakikasiniGetir(aktifMod) * 60;
    kalanSaniye = toplamSaniye;
    ekraniGuncelle();
  }

  /* Ayar giriş alanlarını kayıtlı sürelerle eşitler */
  function ayarGirdileriniSenkronla() {
    var ayarlar = durumGetir().sayacAyarlari;
    if (ayarOdakGirdi) {
      ayarOdakGirdi.value = ayarlar.odakDakika;
    }
    if (ayarKisaGirdi) {
      ayarKisaGirdi.value = ayarlar.kisaMolaDakika;
    }
    if (ayarUzunGirdi) {
      ayarUzunGirdi.value = ayarlar.uzunMolaDakika;
    }
  }

  /* Kullanıcının girdiği özel süreleri doğrular ve kaydeder */
  function ayarlariKaydet(odakDeger, kisaDeger, uzunDeger) {
    var odak = parseInt(odakDeger, 10);
    var kisa = parseInt(kisaDeger, 10);
    var uzun = parseInt(uzunDeger, 10);

    if (isNaN(odak) || odak < 1 || odak > 120 ||
        isNaN(kisa) || kisa < 1 || kisa > 60 ||
        isNaN(uzun) || uzun < 1 || uzun > 90) {
      ayarGirdileriniSenkronla();
      if (typeof durumMesajiCagri === 'function') {
        durumMesajiCagri('Odak (1-120), Kısa Mola (1-60), Uzun Mola (1-90) dk aralığında olmalıdır.', 'hata');
      }
      return;
    }

    var durum = durumGetir();
    durum.sayacAyarlari.odakDakika = odak;
    durum.sayacAyarlari.kisaMolaDakika = kisa;
    durum.sayacAyarlari.uzunMolaDakika = uzun;

    if (!calisiyorMu) {
      toplamSaniye = modDakikasiniGetir(aktifMod) * 60;
      kalanSaniye = toplamSaniye;
    }

    if (ayarPaneli) {
      ayarPaneli.classList.add('gizli');
    }
    if (ayarAcDugme) {
      ayarAcDugme.setAttribute('aria-expanded', 'false');
    }

    ekraniGuncelle();
    degisiklikBildir();

    if (typeof durumMesajiCagri === 'function') {
      durumMesajiCagri('Sayaç süreleri kaydedildi.', 'basari');
    }
  }

  /* Sayaç modunu değiştirir ve süreyi yeni moda göre sıfırlar */
  function modDegistir(yeniMod) {
    if (!MOD_ETIKETLERI[yeniMod]) {
      return;
    }

    zamanlayiciyiDurdur();
    aktifMod = yeniMod;
    toplamSaniye = modDakikasiniGetir(aktifMod) * 60;
    kalanSaniye = toplamSaniye;
    ekraniGuncelle();
  }

  /* Aktif zamanlayıcıyı temizler */
  function zamanlayiciyiDurdur() {
    if (zamanlayiciId !== null) {
      window.clearInterval(zamanlayiciId);
      zamanlayiciId = null;
    }
    calisiyorMu = false;
  }

  /* Geri sayımı başlatır */
  function sayaciBaslat() {
    if (calisiyorMu) {
      return;
    }

    if (kalanSaniye <= 0) {
      toplamSaniye = modDakikasiniGetir(aktifMod) * 60;
      kalanSaniye = toplamSaniye;
    }

    window.OdakKonsolu.ses.baslatSesiCal();

    calisiyorMu = true;
    bitisZamani = Date.now() + kalanSaniye * 1000;

    zamanlayiciId = window.setInterval(function () {
      var farkSaniye = Math.ceil((bitisZamani - Date.now()) / 1000);
      if (farkSaniye <= 0) {
        kalanSaniye = 0;
        seansTamamlandi();
        return;
      }
      if (farkSaniye !== kalanSaniye) {
        kalanSaniye = farkSaniye;
        ekraniGuncelle();
      }
    }, 250);

    ekraniGuncelle();
  }

  /* Geri sayımı duraklatır */
  function sayaciDuraklat() {
    if (!calisiyorMu) {
      return;
    }
    zamanlayiciyiDurdur();
    ekraniGuncelle();
  }

  /* Çalışıyorsa duraklatır, duruyorsa başlatır */
  function sayaciDegistir() {
    if (calisiyorMu) {
      sayaciDuraklat();
    } else {
      sayaciBaslat();
    }
  }

  /* Mevcut modun süresini başa alır */
  function sayaciSifirla() {
    zamanlayiciyiDurdur();
    toplamSaniye = modDakikasiniGetir(aktifMod) * 60;
    kalanSaniye = toplamSaniye;
    ekraniGuncelle();
  }

  /* Mevcut seansı kaydetmeden bir sonraki moda geçer */
  function seansiAtla() {
    var sonrakiMod = aktifMod === 'odak' ? 'kisaMola' : 'odak';
    modDegistir(sonrakiMod);
  }

  /* Süre sıfırlandığında otomatik telemetri kaydı ve sesli uyarı üretir */
  function seansTamamlandi() {
    zamanlayiciyiDurdur();

    if (aktifMod === 'odak') {
      var tamamlananDakika = modDakikasiniGetir('odak');
      ardisikOdakSayaci += 1;

      window.OdakKonsolu.ses.seansBitisSesiCal();

      if (typeof odakTamamlandiCagri === 'function') {
        odakTamamlandiCagri(tamamlananDakika);
      }

      var sonrakiMola = (ardisikOdakSayaci % 4 === 0) ? 'uzunMola' : 'kisaMola';
      aktifMod = sonrakiMola;
    } else {
      window.OdakKonsolu.ses.molaBitisSesiCal();
      aktifMod = 'odak';
    }

    toplamSaniye = modDakikasiniGetir(aktifMod) * 60;
    kalanSaniye = toplamSaniye;
    ekraniGuncelle();
  }

  /* Sayaç panelindeki seçili aktif görev adını günceller */
  function aktifGorevBilgisiniGuncelle(gorev) {
    if (!aktifGorevAlani) {
      return;
    }
    if (gorev && gorev.baslik) {
      aktifGorevAlani.textContent = gorev.baslik;
      aktifGorevAlani.title = gorev.baslik;
    } else {
      aktifGorevAlani.textContent = 'Seçili görev yok';
      aktifGorevAlani.title = '';
    }
  }

  /* JSON geri yükleme sonrası ayarları ve süreyi yeniler */
  function veridenYenile() {
    zamanlayiciyiDurdur();
    ayarGirdileriniSenkronla();
    toplamSaniye = modDakikasiniGetir(aktifMod) * 60;
    kalanSaniye = toplamSaniye;
    ekraniGuncelle();
  }

  /* Sayaç ekranını, mod sekmelerini, ilerleme çizgisini ve sekme başlığını günceller */
  function ekraniGuncelle() {
    var bicimliSure = sureBicimlendir(kalanSaniye);

    if (zamanAlani) {
      zamanAlani.textContent = bicimliSure;
    }

    if (durumEtiketAlani) {
      if (calisiyorMu) {
        durumEtiketAlani.textContent = MOD_ETIKETLERI[aktifMod] + ' ÇALIŞIYOR';
        durumEtiketAlani.classList.add('calisiyor');
      } else if (kalanSaniye < toplamSaniye) {
        durumEtiketAlani.textContent = 'DURAKLATILDI';
        durumEtiketAlani.classList.remove('calisiyor');
      } else {
        durumEtiketAlani.textContent = MOD_ETIKETLERI[aktifMod] + ' HAZIR';
        durumEtiketAlani.classList.remove('calisiyor');
      }
    }

    if (ilerlemeDolgu) {
      var ilerlemeYuzde = toplamSaniye > 0
        ? ((toplamSaniye - kalanSaniye) / toplamSaniye) * 100
        : 0;
      ilerlemeDolgu.style.width = Math.min(100, Math.max(0, ilerlemeYuzde)) + '%';
    }

    if (baslatDugme) {
      baslatDugme.disabled = calisiyorMu;
    }
    if (duraklatDugme) {
      duraklatDugme.disabled = !calisiyorMu;
    }

    modDugmeleri.forEach(function (dugme) {
      var seciliMi = dugme.getAttribute('data-mod') === aktifMod;
      dugme.classList.toggle('aktif', seciliMi);
      dugme.setAttribute('aria-selected', String(seciliMi));
    });

    if (calisiyorMu) {
      document.title = bicimliSure + ' - Odak Konsolu';
    } else {
      document.title = 'ODAK KONSOLU - Geliştirici Görev ve Telemetri';
    }
  }

  window.OdakKonsolu.sayac = {
    baslat: baslat,
    modDegistir: modDegistir,
    sayaciBaslat: sayaciBaslat,
    sayaciDuraklat: sayaciDuraklat,
    sayaciDegistir: sayaciDegistir,
    sayaciSifirla: sayaciSifirla,
    seansiAtla: seansiAtla,
    ayarlariKaydet: ayarlariKaydet,
    aktifGorevBilgisiniGuncelle: aktifGorevBilgisiniGuncelle,
    veridenYenile: veridenYenile,
    ekraniGuncelle: ekraniGuncelle
  };
})();
