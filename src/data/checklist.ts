export interface DeliverableItem {
  id: string;
  category: "Modelleme" | "Montaj & Hareket" | "Teknik Resim & Render" | "Teslim";
  title: string;
  detail: string;
  ownerHint: string;
}

export const ME104_DELIVERABLES: DeliverableItem[] = [
  {
    id: "del-40-parts",
    category: "Modelleme",
    title: "40 Benzersiz Parça (.f3d) Tamamlandı (Ödev Şartı: Min. 35)",
    detail: "Türkay(10) + Ali Burak(10) + Kerem(10) + Emir(10) tüm parçalar yüklendi ve adlandırmaları doğru.",
    ownerHint: "Tüm Ekip",
  },
  {
    id: "del-sketches",
    category: "Modelleme",
    title: "Tüm Sketch'ler Tam Tanımlı (Fully Defined — Siyah)",
    detail: "Ödev föyü (f): Mavi/eksik ölçülü sketch bırakılmadı. En az 5 sketch komutu + 6 solid/surface komutu kullanıldı.",
    ownerHint: "Tüm Ekip",
  },
  {
    id: "del-materials",
    category: "Modelleme",
    title: "Gerçekçi Malzeme & Renk/Doku (Appearance) Atandı",
    detail: "S355JR / S235JR / 42CrMo4 / CuSn12 Bronz / Krom / RAL 1023 Sarı görünümler tüm parçalarda tanımlı.",
    ownerHint: "Tüm Ekip",
  },
  {
    id: "del-logo",
    category: "Modelleme",
    title: "Özel Ekip Logosu Ön P31 Gövdesine Eklendi",
    detail: "Ödev föyü (b): Kendi tasarladığınız ekip logosunu ön P31 UPN 140 dış gövde ortasına (X=0) Emboss veya Decal ile ekleyin.",
    ownerHint: "Türkay",
  },
  {
    id: "del-toolbox",
    category: "Montaj & Hareket",
    title: "7 Toolbox Ailesi (T1–T7) Eklendi (Ödev Şartı: Min. 5)",
    detail: "Insert Fastener (ISO/DIN cıvata, somun, pul) + McMaster-Carr (6207-2RS, DIN 471/472, DIN 988, perçin/kaynak somun, IEC 90L B5, G1/4\" dirsek).",
    ownerHint: "Montajcı",
  },
  {
    id: "del-motion",
    category: "Montaj & Hareket",
    title: "Joint & Hareket Çalışıyor + Inspect > Interference (0 Çarpışma)",
    detail: "Slider (0..575,4 mm → 8°..51°) + P36 kapı (0°..90°) serbest hareket ediyor; 5 farklı strokta 0 çakışma doğrulandı.",
    ownerHint: "Montajcı",
  },
  {
    id: "del-hide-ref",
    category: "Montaj & Hareket",
    title: "7 Parçadaki MONTAJ_REF Sketch Göz İkonları Kapatıldı",
    detail: "Render ve teknik resim almadan önce P01, P04, P10, P11, P13, P31, P32B üzerindeki kırmızı referans sketch'leri gizlendi.",
    ownerHint: "Montajcı",
  },
  {
    id: "del-8-drawings",
    category: "Teknik Resim & Render",
    title: "8 Parçanın Teknik Resim PDF'i Hazırlandı",
    detail: "Ödev föyü: En az 8 farklı parçanın 3 ana görünüş + kesit + antet (Title Block) içeren Fusion Drawing PDF çıktıları.",
    ownerHint: "Ekip",
  },
  {
    id: "del-asm-drawing",
    category: "Teknik Resim & Render",
    title: "Montaj Teknik Resim + Kesit (Section) + Patlatılmış (Exploded) PDF",
    detail: "Ana montajın balonlu BOM tablosu, kesit görünümü ve patlatılmış görünüm içeren Fusion Drawing PDF dosyaları.",
    ownerHint: "Montajcı",
  },
  {
    id: "del-render",
    category: "Teknik Resim & Render",
    title: "Yüksek Kalite Render Görselleri & Montaj Render PDF'i",
    detail: "Kapalı (8°) ve açık (51°) konumda Fusion 360 Render çıktıları alındı ve PDF'e eklendi.",
    ownerHint: "Render / Animasyon",
  },
  {
    id: "del-animation",
    category: "Teknik Resim & Render",
    title: "Patlatma (Explode) ve Yukarı-Aşağı Hareket Animasyon Videosu",
    detail: "Fusion 360 Animation workspace'ten patlatma + toplanma + çalışma hareketi videosu export edildi.",
    ownerHint: "Render / Animasyon",
  },
  {
    id: "del-submit",
    category: "Teslim",
    title: "Final Klasör Paketleme & Teslim (17 Ocak Son Tarih)",
    detail: "Tüm .f3d dosyaları, PDF teknik resimler, renderlar ve video tek düzenli teslim paketinde kontrol edildi.",
    ownerHint: "Türkay",
  },
];
