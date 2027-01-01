/* Web Audio API tabanlı sentetik sesli uyarı modülü */

(function () {
  'use strict';

  window.OdakKonsolu = window.OdakKonsolu || {};

  var sesBaglami = null;
  var sesAcik = true;

  /* Tarayıcı ses bağlamını gerektiğinde oluşturur ve etkinleştirir */
  function baglamiHazirla() {
    var SesBaglamSinifi = window.AudioContext || window.webkitAudioContext;
    if (!SesBaglamSinifi) {
      return null;
    }

    if (!sesBaglami) {
      sesBaglami = new SesBaglamSinifi();
    }

    if (sesBaglami.state === 'suspended') {
      sesBaglami.resume().catch(function () {
        /* Kullanıcı etkileşimi öncesi otomatik oynatma engellenebilir */
      });
    }

    return sesBaglami;
  }

  /* Tek bir yumuşak zarflı sentetik nota çalar */
  function notaCal(baglam, frekans, baslangicGecikme, sure, sesSeviyesi, dalgaTuru) {
    var baslangic = baglam.currentTime + baslangicGecikme;
    var bitis = baslangic + sure;

    var osilator = baglam.createOscillator();
    var kazanc = baglam.createGain();

    osilator.type = dalgaTuru || 'sine';
    osilator.frequency.setValueAtTime(frekans, baslangic);

    /* Tıklama sesini önlemek için yumuşak yükselme ve sönümleme */
    kazanc.gain.setValueAtTime(0.0001, baslangic);
    kazanc.gain.linearRampToValueAtTime(sesSeviyesi, baslangic + 0.015);
    kazanc.gain.exponentialRampToValueAtTime(0.0001, bitis);

    osilator.connect(kazanc);
    kazanc.connect(baglam.destination);

    osilator.start(baslangic);
    osilator.stop(bitis + 0.02);
  }

  /* Ses tercihini günceller */
  function sesDurumunuAyarla(acikMi) {
    sesAcik = Boolean(acikMi);
  }

  /* Sesin açık olup olmadığını döndürür */
  function sesAcikMi() {
    return sesAcik;
  }

  /* Sayaç başlatıldığında kısa ve hafif tıklama tonu üretir */
  function baslatSesiCal() {
    if (!sesAcik) {
      return;
    }
    var baglam = baglamiHazirla();
    if (!baglam) {
      return;
    }
    notaCal(baglam, 540, 0, 0.08, 0.08, 'triangle');
  }

  /* Odak seansı bittiğinde üç notalı temiz bildirim tonu çalar */
  function seansBitisSesiCal() {
    if (!sesAcik) {
      return;
    }
    var baglam = baglamiHazirla();
    if (!baglam) {
      return;
    }
    notaCal(baglam, 587.33, 0.0, 0.22, 0.14, 'sine');
    notaCal(baglam, 783.99, 0.16, 0.22, 0.14, 'sine');
    notaCal(baglam, 987.77, 0.32, 0.34, 0.15, 'sine');
  }

  /* Mola bittiğinde iki notalı kısa hatırlatma tonu çalar */
  function molaBitisSesiCal() {
    if (!sesAcik) {
      return;
    }
    var baglam = baglamiHazirla();
    if (!baglam) {
      return;
    }
    notaCal(baglam, 440.0, 0.0, 0.18, 0.12, 'sine');
    notaCal(baglam, 659.25, 0.15, 0.28, 0.13, 'sine');
  }

  window.OdakKonsolu.ses = {
    baglamiHazirla: baglamiHazirla,
    sesDurumunuAyarla: sesDurumunuAyarla,
    sesAcikMi: sesAcikMi,
    baslatSesiCal: baslatSesiCal,
    seansBitisSesiCal: seansBitisSesiCal,
    molaBitisSesiCal: molaBitisSesiCal
  };
})();
