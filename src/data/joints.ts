export interface JointStep {
  step: number;
  phase: "Alt Şasi" | "1. Kat & Silindir" | "2–4. Kat & Sol Kule" | "Üst Platform & Kapı";
  title: string;
  parts: string;
  jointType: string;
  criticalNote: string;
}

export const JOINT_STEPS: JointStep[] = [
  {
    step: 0,
    phase: "Alt Şasi",
    title: "Alt Şasi & HPU Sabitleme (Ground)",
    parts: "P01(2), P02(2), P03(2), P04(2), Alt P37+P05(4), Alt P06(4), P07(6), P08(1), Alt P28(8), P30+T6",
    jointType: "Rigid Group + Ground",
    criticalNote: "Önce P01'deki 3 MONTAJ_REF sketch'i ve P04'teki MONTAJ_REF sketch'i ile tüm parçaları tık-tık Rigid yap, sonra hepsini Ground ile sabitle.",
  },
  {
    step: 1,
    phase: "1. Kat & Silindir",
    title: "Sağ Kule 1. Kat Dış Kollar (P09)",
    parts: "Sağ 1. Kat 2× P09 + 6× P14 (flanş İÇE) ↔ Alt P06 (X=+150, Z=230)",
    jointType: "Ön yüz (Y=+670): Revolute • Arka yüz (Y=-670): Cylindrical",
    criticalNote: "P14 bronz flanşları P09'da İÇE (Y=635..640) bakar. Arka yüze Cylindrical vermek aşırı kısıtlamayı önler.",
  },
  {
    step: 2,
    phase: "1. Kat & Silindir",
    title: "Sağ Kule 1. Kat İç Alt Grubu",
    parts: "2× P11 + P13 + 4× Üst P28 + 6× P14 (flanş DIŞA)",
    jointType: "Rigid Group (K1_Ic_Sag)",
    criticalNote: "P11 MONTAJ_REF (450 mm) karesine P13'ü, P13 MONTAJ_REF'ine 4× Üst P28'i tık-tık Rigid yapıp tek alt grup yap.",
  },
  {
    step: 3,
    phase: "1. Kat & Silindir",
    title: "1. Kat Orta X-Mafsalı",
    parts: "K1_Ic_Sag ↔ Ön & Arka P09 orta delikleri (P15 pimi)",
    jointType: "Ön: Revolute • Arka: Cylindrical",
    criticalNote: "P14 flanşları Y=±635 düzleminde 0,00 mm öpüşür.",
  },
  {
    step: 4,
    phase: "1. Kat & Silindir",
    title: "Alt Tekerlek Grubu & Ray Kayması",
    parts: "P20 + P22 + T4(6207) + P21 + T5 ↔ P11 alt ucu & Alt P05 rayı",
    jointType: "P21↔P20: Revolute • P20 ekseni↔P05 rayı (Z=230): Pin-Slot (Y, X)",
    criticalNote: "Tekerlek Ø94 (R=47) → Z=230'da alt ray flanşına (Z=183) 0,00 mm teğet, üst flanşa +8,0 mm boşluklu kayar.",
  },
  {
    step: 5,
    phase: "1. Kat & Silindir",
    title: "Hidrolik Silindir Alt Montajı (4 Adet)",
    parts: "Kovan Grubu (P24+P27+T7) & Mil Grubu (P25+P26)",
    jointType: "Grup içi Rigid • Kovan↔Mil: Slider (0..575,4 mm)",
    criticalNote: "SADECE SAĞ KULE 1. SİLİNDİRDE Slider limiti (Min=0, Max=575,4 mm) ver! Bu tek Slider tüm makası sürecek!",
  },
  {
    step: 6,
    phase: "1. Kat & Silindir",
    title: "Sağ Silindirlerin P28'e Bağlanması (İLK HAREKET TESTİ!)",
    parts: "Ön silindir (Y=+320) & Arka silindir (Y=-320) ↔ Alt/Üst P28",
    jointType: "Ön: Alt Revolute / Üst Revolute / Slider • Arka: Alt Revolute / Üst Cylindrical / Cylindrical",
    criticalNote: "BURADA DUR VE TEST ET: Sağ Slider'ı 0 → 575,4 mm sürükle! 1. Kat pürüzsüz 8° → 51° kalkıyorsa devam et!",
  },
  {
    step: 7,
    phase: "2–4. Kat & Sol Kule",
    title: "2., 3. ve 4. Kat İç Grupları (P10 + P12)",
    parts: "Her katta 2× P10 + P12 + 6× P14 (flanş DIŞA)",
    jointType: "Rigid Group (Kat2_Ic, Kat3_Ic, Kat4_Ic)",
    criticalNote: "P10'daki MONTAJ_REF Ø88,9 kırmızı dairesine P12 boru ucunu tık-tık Rigid yap.",
  },
  {
    step: 8,
    phase: "2–4. Kat & Sol Kule",
    title: "Katlar Arası Eklemler (REV. 4.3 KRİTİK DÜZELTME!)",
    parts: "Kat 1→2→3→4 tüm P09 & P10 uç ve orta X eklemleri",
    jointType: "Ön yüz (Y=+670): Revolute • Arka yüz (Y=-670) P09: TAM 1 eklem Revolute + diğer 2 eklem Cylindrical!",
    criticalNote: "KRİTİK (Hata 9 çözümü): Arka yüz P09'da 3 eklemin 3'ü de Cylindrical olursa kol Y ekseninde kayar! 1 Revolute + 2 Cylindrical şart!",
  },
  {
    step: 9,
    phase: "2–4. Kat & Sol Kule",
    title: "Sol Kule (1–4. Kat + 2 Silindir) Kurulumu",
    parts: "Sol Kule (X < 0) 4 kat + 2 hidrolik silindir",
    jointType: "Sağ kuleyle birebir aynı — SOL SİLİNDİRLERDE Slider limiti YOK (Cylindrical)",
    criticalNote: "Sol kule tahriğini Üst Platform üzerinden alacak; böylece çift tahrik çakışması olmaz.",
  },
  {
    step: 10,
    phase: "2–4. Kat & Sol Kule",
    title: "Üst Tekerlek Grupları (4 Adet P38)",
    parts: "P38 + P23 + T4 + P21 + T5 ↔ 4. Kat P09 üst kayar delikleri",
    jointType: "P38↔P09: Rigid/Revolute • P21↔P38: Revolute",
    criticalNote: "4. kat P09 dış uçlarına (Y=626..754) takılır.",
  },
  {
    step: 11,
    phase: "Üst Platform & Kapı",
    title: "Üst Platform & Korkuluk Rigid Grubu",
    parts: "P31(2), P32A(2), P32B(2), P32C(4), P33(1), Üst P06(4), Üst P37+P05(4), P34A-D(14), P35(13)",
    jointType: "Rigid Group (Ust_Platform_ASM — P36 Kapısı HARİÇ!)",
    criticalNote: "P31 MONTAJ_REF (8 nokta) → P32A/B/C ve P32B MONTAJ_REF → Üst P37+P05 ile sıfır göz kararıyla topla!",
  },
  {
    step: 12,
    phase: "Üst Platform & Kapı",
    title: "Üst Platform ↔ Sağ & Sol Kule Bağlantısı (TEKİLLİKSİZ!)",
    parts: "Ust_Platform_ASM ↔ 4. Kat P10 üst sabit delikleri & Üst P05 rayı",
    jointType: "Sağ Kule: X=+150 Revolute (+arka Cylindrical) & Üst P38↔P05 Pin-Slot • Sol Kule: X=-150 Cylindrical!",
    criticalNote: "KRİTİK (Hata 8 çözümü): Üst Platform Sol Kule X=-150'ye de doğrudan bağlandığı için Z_L = Z_R sıfır tekillikle garanti olur!",
  },
  {
    step: 13,
    phase: "Üst Platform & Kapı",
    title: "6× P18 Merkez Senkronizasyon Plakaları",
    parts: "6× P18 ↔ X=+150 ve X=-150 ara kat P17 pimleri (Kat 1-2, 2-3, 3-4)",
    jointType: "Sağ P17 ucu: Revolute • Sol P17 ucu: Pin-Slot (dönme Y, kayma X)!",
    criticalNote: "Sol uçta Pin-Slot (X kayma) vererek 300 mm ölü nokta tekilliğini %100 engeller, plakaları tam yatay tutarsınız!",
  },
  {
    step: 14,
    phase: "Üst Platform & Kapı",
    title: "P36 Kapısı, P19 Takozları & Final Çarpışma Testi",
    parts: "P36 ↔ P34C burçları (2×M10×90) • 12× P19 ↔ P09 (M12×75)",
    jointType: "P36: Revolute (Min=0°, Max=90° içe) • P19: Revolute (0°–90°)",
    criticalNote: "Son adım: Slider = 0, 150, 300, 450 ve 575,4 mm'de 'Inspect > Interference' çalıştır (0 çakışma) ve MONTAJ_REF göz ikonlarını kapat!",
  },
];
