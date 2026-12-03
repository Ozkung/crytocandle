# CryptoCandle

หน้าเว็บดูราคาคริปโตแบบ real-time พร้อมกราฟแท่งเทียน (candlestick)

- รายการเหรียญยอดนิยม 20 เหรียญ (คู่ USDT) พร้อมราคาและ % เปลี่ยนแปลง 24 ชม.
- กราฟแท่งเทียน + volume เลือก timeframe ได้ (1m – 1W)
- อัปเดตสดผ่าน WebSocket ของ Binance (public API ไม่ต้องใช้ API key)

## วิธีรัน

ใช้ Next.js (App Router) + TypeScript + lightweight-charts

```bash
npm install
npm run dev
```

แล้วเปิด http://localhost:3000

แก้รายการเหรียญได้ที่ `COINS` ใน `lib/binance.ts`
