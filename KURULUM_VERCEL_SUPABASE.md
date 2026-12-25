# ME 104 Scissor Lift Portalı — Ücretsiz 7/24 Online Yayınlama Rehberi (Supabase + Vercel)

Bu portal hem bilgisayarınızda anında lokal olarak çalışır, hem de **0 TL (tamamen ücretsiz, kredi kartsız)** **Supabase + Vercel** ile 7/24 açık kalıcı HTTPS linkine (`https://me104-scissor-lift.vercel.app`) çıkarılır. Bilgisayarınızın açık kalmasına gerek kalmaz.

---

## Adım 1 — Supabase Bulut Depolama + Veritabanı (2 Dakika)

1. [supabase.com](https://supabase.com) adresine girip ücretsiz hesap açın → **New Project** (isim: `me104-scissor-lift`, bölge: Frankfurt).
2. Proje açılınca sol menüden **SQL Editor → New Query** ekranına girin.
3. Bu klasördeki `supabase_setup.sql` dosyasının içindeki tüm kodu yapıştırıp **RUN** tuşuna basın.
   - Bu tek komut: `part_submissions` tablosunu, `project_checklist` tablosunu ve 50 MB limitli `me104-f3d` dosya deposunu (Storage Bucket) otomatik oluşturur.
4. Sol menüden **Project Settings → API** bölümüne girip şu iki değeri kopyalayın:
   - **Project URL** (`https://xxxx.supabase.co`) → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## Adım 2 — Vercel ile 7/24 Ücretsiz Yayına Alma (2 Dakika)

1. Bu klasörü (`me104-scissor-lift-portal`) GitHub'a özel/açık yeni bir repo olarak yükleyin (veya `npx vercel` ile direkt terminalden gönderin).
2. [vercel.com](https://vercel.com) → **Add New Project** → GitHub reponuzu seçin.
3. **Environment Variables** kısmına Adım 1'de kopyaladığınız 2 değişkeni ekleyin:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. **Deploy** tuşuna basın! ~1 dakika içinde hazır linkinizi (`https://...vercel.app`) Türkay, Ali Burak, Kerem ve Emir'le paylaşabilirsiniz.

### Ekibe Direkt Kişisel Link Gönderme İpucu
* Türkay: `https://SİTE_LİNKİNİZ/?kisi=turkay`
* Ali Burak: `https://SİTE_LİNKİNİZ/?kisi=aliburak`
* Kerem: `https://SİTE_LİNKİNİZ/?kisi=kerem`
* Emir: `https://SİTE_LİNKİNİZ/?kisi=emir`

---

## Lokal Test Etme (Kendi Bilgisayarında)

```powershell
cd C:\Users\Türkay\Desktop\Projeler\me104-scissor-lift-portal
npm install
npm run dev
```
Tarayıcıda `http://localhost:3000` açın. `.env.local` yoksa otomatik **Lokal Test Modu**nda çalışır ve yüklediğiniz `.f3d` dosyalarını `.local-data/uploads/` içine kaydeder.
