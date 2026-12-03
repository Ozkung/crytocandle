# CryptoCandle

หน้าเว็บดูราคาคริปโตแบบ real-time พร้อมกราฟแท่งเทียน (candlestick)

- รายการเหรียญยอดนิยม 20 เหรียญ (คู่ USDT) พร้อมราคาและ % เปลี่ยนแปลง 24 ชม.
- กราฟแท่งเทียน + volume เลือก timeframe ได้ (1m – 1W)
- อัปเดตสดผ่าน WebSocket ของ Binance (public API ไม่ต้องใช้ API key)

## วิธีรัน

เป็น static site ไม่ต้อง build เปิดผ่าน web server อะไรก็ได้ เช่น

```bash
python3 -m http.server 8000
```

แล้วเปิด http://localhost:8000

แก้รายการเหรียญได้ที่ตัวแปร `COINS` ใน `app.js`
