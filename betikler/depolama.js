/* Veri kalıcılığı (LocalStorage) ve JSON yedekleme / geri yükleme modülü */

(function () {
  'use strict';

  window.OdakKonsolu = window.OdakKonsolu || {};

  var DEPOLAMA_ANAHTARI = 'odak_konsolu_veri_v1';
  var GECERLI_DURUMLAR = ['yapilacak', 'devam', 'tamamlandi'];
  var GECERLI_ONCELIKLER = ['dusuk', 'orta', 'yuksek'];

  /* İki basamaklı sayı biçimlendirme yardımcısı */
  function ikiBasamak(sayi) {
    return sayi < 10 ? '0' + sayi : String(sayi);
  }

  /* Verilen Date nesnesinden yerel YYYY-AA-GG anahtarı üretir */
  function tarihAnahtariOlustur(tarih) {
    var yil = tarih.getFullYear();
    var ay = ikiBasamak(tarih.getMonth() + 1);
    var gun = ikiBasamak(tarih.getDate());
    return yil + '-' + ay + '-' + gun;
  }

  /* Bugünün YYYY-AA-GG anahtarını döndürür */
  function bugunAnahtariGetir() {
    return tarihAnahtariOlustur(new Date());
  }

  /* Temiz başlangıç veri yapısı oluşturur */
  function varsayilanDurumOlustur() {
    return {
      surum: 1,
      gorevListesi: [],
      aktifGorevId: null,
      sayacAyarlari: {
        odakDakika: 25,
        kisaMolaDakika: 5,
        uzunMolaDakika: 15
      },
      sesAcik: true,
      telemetriKayitlari: {}
    };
  }

  /* Sayısal değeri belirli alt ve üst sınırlar arasında doğrular */
  function sinirliTamSayi(deger, altSinir, ustSinir, varsayilan) {
    var sayi = parseInt(deger, 10);
    if (isNaN(sayi)) {
      return varsayilan;
    }
    if (sayi < altSinir) {
      return altSinir;
    }
    if (sayi > ustSinir) {
      return ustSinir;
    }
    return sayi;
  }

  /* Dışarıdan gelen veya LocalStorage'dan okunan ham veriyi doğrular ve temizler */
  function jsonVerisiniDogrula(hamVeri) {
    if (!hamVeri || typeof hamVeri !== 'object' || Array.isArray(hamVeri)) {
      return { gecerli: false, hata: 'Geçersiz JSON yapısı: kök nesne bekleniyor.' };
    }

    if (!Array.isArray(hamVeri.gorevListesi)) {
      return { gecerli: false, hata: 'Eksik veya hatalı alan: gorevListesi dizi olmalı.' };
    }

    if (!hamVeri.sayacAyarlari || typeof hamVeri.sayacAyarlari !== 'object') {
      return { gecerli: false, hata: 'Eksik veya hatalı alan: sayacAyarlari nesne olmalı.' };
    }

    if (!hamVeri.telemetriKayitlari || typeof hamVeri.telemetriKayitlari !== 'object' || Array.isArray(hamVeri.telemetriKayitlari)) {
      return { gecerli: false, hata: 'Eksik veya hatalı alan: telemetriKayitlari nesne olmalı.' };
    }

    var temizGorevler = [];
    var gorulenIdler = {};
    var i;

    for (i = 0; i < hamVeri.gorevListesi.length; i += 1) {
      var oge = hamVeri.gorevListesi[i];
      if (!oge || typeof oge !== 'object' || typeof oge.baslik !== 'string' || !oge.baslik.trim()) {
        return { gecerli: false, hata: 'Görev listesinde geçersiz kayıt bulundu.' };
      }

      var gorevId = (typeof oge.id === 'string' && oge.id.trim()) ? oge.id.trim() : ('grv-' + Date.now() + '-' + i);
      if (gorulenIdler[gorevId]) {
        gorevId = gorevId + '-' + i;
      }
      gorulenIdler[gorevId] = true;

      var durum = GECERLI_DURUMLAR.indexOf(oge.durum) !== -1 ? oge.durum : 'yapilacak';
      var oncelik = GECERLI_ONCELIKLER.indexOf(oge.oncelik) !== -1 ? oge.oncelik : 'orta';
      var etiket = typeof oge.etiket === 'string' ? oge.etiket.trim().slice(0, 24) : '';
      var odakSeansi = sinirliTamSayi(oge.odakSeansi, 0, 9999, 0);

      temizGorevler.push({
        id: gorevId,
        baslik: oge.baslik.trim().slice(0, 120),
        etiket: etiket,
        oncelik: oncelik,
        durum: durum,
        odakSeansi: odakSeansi,
        olusturmaTarihi: typeof oge.olusturmaTarihi === 'string' ? oge.olusturmaTarihi : new Date().toISOString()
      });
    }

    var temizTelemetri = {};
    var tarihAnahtarlari = Object.keys(hamVeri.telemetriKayitlari);
    var tarihDeseni = /^\d{4}-\d{2}-\d{2}$/;

    for (i = 0; i < tarihAnahtarlari.length; i += 1) {
      var anahtar = tarihAnahtarlari[i];
      var kayit = hamVeri.telemetriKayitlari[anahtar];
      if (!tarihDeseni.test(anahtar) || !kayit || typeof kayit !== 'object') {
        continue;
      }
      temizTelemetri[anahtar] = {
        tamamlananSeans: sinirliTamSayi(kayit.tamamlananSeans, 0, 500, 0),
        toplamDakika: sinirliTamSayi(kayit.toplamDakika, 0, 1440, 0)
      };
    }

    var aktifId = null;
    if (typeof hamVeri.aktifGorevId === 'string' && gorulenIdler[hamVeri.aktifGorevId]) {
      aktifId = hamVeri.aktifGorevId;
    }

    var temizVeri = {
      surum: 1,
      gorevListesi: temizGorevler,
      aktifGorevId: aktifId,
      sayacAyarlari: {
        odakDakika: sinirliTamSayi(hamVeri.sayacAyarlari.odakDakika, 1, 120, 25),
        kisaMolaDakika: sinirliTamSayi(hamVeri.sayacAyarlari.kisaMolaDakika, 1, 60, 5),
        uzunMolaDakika: sinirliTamSayi(hamVeri.sayacAyarlari.uzunMolaDakika, 1, 90, 15)
      },
      sesAcik: typeof hamVeri.sesAcik === 'boolean' ? hamVeri.sesAcik : true,
      telemetriKayitlari: temizTelemetri
    };

    return { gecerli: true, veri: temizVeri };
  }

  /* LocalStorage üzerinden kayıtlı veriyi okur; yoksa varsayılanı döndürür */
  function veriyiYukle() {
    try {
      var metin = window.localStorage.getItem(DEPOLAMA_ANAHTARI);
      if (!metin) {
        return varsayilanDurumOlustur();
      }
      var cozulmus = JSON.parse(metin);
      var sonuc = jsonVerisiniDogrula(cozulmus);
      if (sonuc.gecerli) {
        return sonuc.veri;
      }
      return varsayilanDurumOlustur();
    } catch (hata) {
      return varsayilanDurumOlustur();
    }
  }

  /* Uygulama durumunu LocalStorage'a tek anahtarda kaydeder */
  function veriyiKaydet(durum) {
    try {
      window.localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(durum));
      return true;
    } catch (hata) {
      return false;
    }
  }

  /* Durumu tarih damgalı JSON dosyası olarak indirir */
  function jsonDisaAktar(durum) {
    var tarihDamgasi = bugunAnahtariGetir();
    var dosyaAdi = 'odak-konsolu-yedek-' + tarihDamgasi + '.json';
    var icerik = JSON.stringify(durum, null, 2);
    var ikiliVeri = new Blob([icerik], { type: 'application/json;charset=utf-8' });
    var adres = URL.createObjectURL(ikiliVeri);

    var baglanti = document.createElement('a');
    baglanti.href = adres;
    baglanti.download = dosyaAdi;
    document.body.appendChild(baglanti);
    baglanti.click();
    document.body.removeChild(baglanti);

    window.setTimeout(function () {
      URL.revokeObjectURL(adres);
    }, 500);

    return dosyaAdi;
  }

  /* Seçilen JSON dosyasını okur, doğrular ve ilgili geri çağrıyı çalıştırır */
  function jsonDosyasiOku(dosya, basariCagri, hataCagri) {
    if (!dosya) {
      hataCagri('Dosya seçilmedi.');
      return;
    }

    var okuyucu = new FileReader();
    okuyucu.onload = function (olay) {
      try {
        var metin = olay.target.result;
        var cozulmus = JSON.parse(metin);
        var dogrulama = jsonVerisiniDogrula(cozulmus);
        if (!dogrulama.gecerli) {
          hataCagri(dogrulama.hata);
          return;
        }
        basariCagri(dogrulama.veri);
      } catch (hata) {
        hataCagri('JSON dosyası okunamadı: biçim hatalı.');
      }
    };

    okuyucu.onerror = function () {
      hataCagri('Dosya okuma sırasında bir hata oluştu.');
    };

    okuyucu.readAsText(dosya, 'utf-8');
  }

  window.OdakKonsolu.depolama = {
    DEPOLAMA_ANAHTARI: DEPOLAMA_ANAHTARI,
    tarihAnahtariOlustur: tarihAnahtariOlustur,
    bugunAnahtariGetir: bugunAnahtariGetir,
    varsayilanDurumOlustur: varsayilanDurumOlustur,
    veriyiYukle: veriyiYukle,
    veriyiKaydet: veriyiKaydet,
    jsonDisaAktar: jsonDisaAktar,
    jsonVerisiniDogrula: jsonVerisiniDogrula,
    jsonDosyasiOku: jsonDosyasiOku
  };
})();
