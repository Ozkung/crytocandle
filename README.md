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

