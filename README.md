# CryptoCandle

หน้าเว็บดูราคาคริปโตแบบ real-time พร้อมกราฟแท่งเทียน (candlestick)

- ทุกเหรียญที่เทรดคู่ USDT บน Binance พร้อมราคาและ % เปลี่ยนแปลง 24 ชม. ค้นหาและเรียงตาม Volume / % / ชื่อได้
- กราฟแท่งเทียน + volume เลือก timeframe ได้ (1m – 1W)
- อัปเดตสดผ่าน WebSocket ของ Binance (public API ไม่ต้องใช้ API key)

## วิธีรัน

ใช้ Next.js (App Router) + TypeScript + lightweight-charts

```bash
npm install
npm run dev
```

แล้วเปิด http://localhost:3000


## เก็บข้อมูลลง Supabase ทุก 15 นาที (Prisma)

ตัวเก็บข้อมูลจะดึงแท่งเทียน 15 นาทีของทุกคู่ USDT จาก Binance แล้วบันทึกลงตาราง `candles_15m`
(model `Candle15m` ใน `prisma/schema.prisma`): ราคาเปิด `open`, ราคาปิด `close`,
ราคาสูงสุด `high`, ราคาต่ำสุด `low` และ volume — ดึงย้อนหลัง 8 แท่งทุกรอบ
ถ้ารอบไหนช้าหรือหลุดไปข้อมูลก็ไม่ขาด และไม่บันทึกซ้ำ

### Deploy บน Vercel (แพลน Hobby)

Vercel Hobby ตั้ง cron ได้วันละครั้ง เลยใช้ GitHub Actions เป็นตัวตั้งเวลาทุก 15 นาที
แล้วยิงไปที่ `/api/cron/collect` บน Vercel (route นี้รันใน region `sin1` Singapore ใกล้ Supabase)

1. Vercel → Project → Settings → Environment Variables ใส่
   - `DATABASE_URL` (transaction pooler, port 6543)
   - `DIRECT_URL` (session pooler, port 5432) — ตั้งเฉพาะ Production; ใช้รัน `prisma migrate deploy` ตอน deploy
   - `CRON_SECRET` (สุ่มเองด้วย `openssl rand -hex 32`)
2. Redeploy — ตอน deploy production จะสร้าง/อัปเดตตารางให้อัตโนมัติ (`scripts/vercel-build.sh`)
3. GitHub → Settings → Secrets and variables → Actions
   - Secret `CRON_SECRET` = ค่าเดียวกับบน Vercel
   - Variable `APP_URL` = URL production เช่น `https://xxx.vercel.app`
4. กด Run workflow "Collect 15m candles" ในแท็บ Actions เพื่อทดสอบ

### เก็บข้อมูลย้อนหลัง (backfill)

GitHub → Actions → **Backfill candles** → Run workflow → ใส่จำนวนวัน (ค่าเริ่มต้น 7, สูงสุด 30)
workflow จะเรียก `/api/cron/backfill` บน Vercel ทีละ 40 เหรียญจนครบทุกเหรียญ
รันซ้ำได้ — แท่งที่มีอยู่แล้วจะถูกข้าม

### รันในเครื่อง

- `npm run collect` เก็บข้อมูล 1 รอบผ่าน `DATABASE_URL` ใน `.env`
- `npm run backfill -- 7` เก็บข้อมูลย้อนหลัง 7 วัน

แก้ schema: แก้ `prisma/schema.prisma` แล้วรัน `npx prisma migrate dev --name <ชื่อ>`

## Health check

`GET /api/health` (ไม่ต้องใช้ secret) ตรวจ 3 อย่าง:

| check | ok เมื่อ |
|---|---|
| `database` | ต่อ Supabase ได้ |
| `binance` | ต่อ Binance API ได้ (จาก region เดียวกับตัวเก็บข้อมูล) |
| `collector` | แท่งเทียนล่าสุดที่เก็บไว้ปิดไปไม่เกิน 60 นาที |

ตอบ `200` + `"status":"ok"` เมื่อปกติทั้งหมด, `503` + `"degraded"` เมื่อมีบางอย่างผิดปกติ,
`503` + `"down"` เมื่อต่อฐานข้อมูลไม่ได้ — ใช้กับ uptime monitor (เช่น UptimeRobot, Better Stack) ได้เลย
