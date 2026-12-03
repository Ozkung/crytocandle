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

1. คัดลอก `.env.example` เป็น `.env` แล้วใส่ connection string (รหัสผ่านที่มีอักขระพิเศษต้อง URL-encode)
2. `npm install` (จะรัน `prisma generate` ให้อัตโนมัติ)
3. สร้างตาราง: `npm run db:migrate` (`prisma migrate deploy` ผ่าน `DIRECT_URL`)
4. ทดสอบเก็บข้อมูล 1 รอบ: `npm run collect`
5. ตั้งให้รันอัตโนมัติ: เพิ่ม GitHub secret ชื่อ `DATABASE_URL` แล้ว workflow
   `.github/workflows/collect.yml` จะรันทุก 15 นาที (กดรันเองได้ที่แท็บ Actions)

แก้ schema: แก้ `prisma/schema.prisma` แล้วรัน `npx prisma migrate dev --name <ชื่อ>`
