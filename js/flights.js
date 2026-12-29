/* =====================================================================
 * 北京行程 2027 — 航班資料（去程／回程）
 * ---------------------------------------------------------------------
 * 來源：訂票截圖（Trip.com / 攜程）
 *  去程 2027-01-04（一）九元航空 AQ1001：17:05 廣州白雲 T2 → 20:15 北京大興（3 小時 10 分）
 *  回程 2027-01-11（一）南方航空 CZ3178：20:30 北京大興 → 23:40 廣州白雲 T2（3 小時 10 分）
 *  boardingBefore：起飛前幾分鐘開始登機（主頁航班卡用來計算「距登機時間」）
 *  closeBefore   ：起飛前幾分鐘登機口關閉
 *  登機口：航空公司通常起飛前幾小時才公佈 → 主頁航班卡可以點擊手動輸入（存在手機）
 * ===================================================================== */
window.TRIP_FLIGHTS = {
  out: {
    id: "out", label: "去程", date: "2027-01-04", weekday: "一",
    airline: "九元航空", flightNo: "AQ1001",
    dep: { code: "CAN", city: "廣州", airport: "廣州白雲", terminal: "T2" },
    arr: { code: "PKX", city: "北京", airport: "北京大興", terminal: "" },
    depTime: "17:05", arrTime: "20:15", duration: "3 小時 10 分",
    passengers: ["HUI/CHIU MING", "卢慧楹", "蒋思琪"],
    boardingBefore: 45, closeBefore: 20,
    airportLink: { label: "白雲機場航班動態", url: "https://www.gbiac.net/" }
  },
  ret: {
    id: "ret", label: "回程", date: "2027-01-11", weekday: "一",
    airline: "南方航空", flightNo: "CZ3178",
    dep: { code: "PKX", city: "北京", airport: "北京大興", terminal: "" },
    arr: { code: "CAN", city: "廣州", airport: "廣州白雲", terminal: "T2" },
    depTime: "20:30", arrTime: "23:40", duration: "3 小時 10 分",
    passengers: ["HUI/CHIU MING", "卢慧楹", "蒋思琪"],
    boardingBefore: 45, closeBefore: 20,
    airportLink: { label: "大興機場航班動態", url: "https://www.bdia.com.cn/" }
  }
};
