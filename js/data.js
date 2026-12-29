/* =====================================================================
 * 北京行程 2027 — 行程資料
 * ---------------------------------------------------------------------
 * 這是整個 App 唯一的資料檔，改行程／加地點只要改這裡。
 *
 * 座標一律用 WGS-84（GPS、OpenStreetMap 的座標系）。
 * App 在地圖上會自動換算成高德底圖用的 GCJ-02，導航連結也會各自用對的座標系。
 *
 * 「約略位置」= 餐廳在商場／胡同內、無法從公開圖資取得精確門牌座標，
 * 已放在正確的街道／商場位置（誤差約 50–200 公尺）。
 * 在 App 裡點開該地點 →「用目前位置校正」即可用人站在現場的 GPS 覆寫，
 * 也可以直接改下面的 lat / lng。
 *
 * 每個行程項目：
 *   id     唯一代碼
 *   time   顯示用的時間文字（照行程表寫，例如「上午」「17:30–18:00」「機場」）
 *   start  實際開始時間 "HH:MM"（沒有就省略）
 *   end    實際結束時間 "HH:MM"（沒有就省略）
 *   est    預估開始時間（沒有 start 的項目用它來排「現在／下一站」與倒數）
 *   title  標題
 *   desc   備註（可含 \n 換行；沒有就省略）
 *   poi    主要地點 id（可省略）
 *   via    順路經過的地點 id 陣列（只顯示在地圖上，不另佔時間軸）
 * ===================================================================== */

window.TRIP = {
  title: "北京 · 2027",
  subtitle: "1/4 – 1/11 · 8 天 7 夜",
  startDate: "2027-01-04",
  endDate: "2027-01-11",
  hotelPoi: "hotel",

  categories: {
    attraction: { label: "景點", glyph: "景", color: "#C0503A", bg: "#F8E5DF" },
    food:       { label: "餐廳", glyph: "食", color: "#C0761C", bg: "#FBEEDA" },
    hotel:      { label: "住宿", glyph: "宿", color: "#7A5EA8", bg: "#EEE8F7" },
    activity:   { label: "活動", glyph: "活", color: "#2E7E8F", bg: "#DFF0F3" },
    transport:  { label: "交通", glyph: "行", color: "#4C7C59", bg: "#E4EFE7" }
  },

  /* ------------------------------------------------------------------ */
  pois: {
    pkx: {
      name: "北京大興國際機場", short: "大興機場", cat: "transport",
      lat: 39.5095, lng: 116.4108,
      address: "大興區榆垡鎮・航站樓"
    },
    hotel: {
      name: "北京勁松地鐵站瑞貝庭公寓酒店", short: "瑞貝庭酒店", cat: "hotel",
      lat: 39.88383, lng: 116.44566,
      address: "朝陽區勁松路1號（地鐵 10 號線勁松站步行約 10 分鐘）",
      note: "位於勁松路 1 號（近勁松橋）；由勁松站沿勁松路行約 10 分鐘。如定位有出入，可用「用目前位置設為住宿點」校正。"
    },
    guijie: {
      name: "簋街（東直門內大街）", short: "簋街", cat: "food",
      lat: 39.9398, lng: 116.4232,
      address: "東城區東直門內大街（東直門—北新橋）"
    },
    guanshi: {
      name: "管氏翅吧（潘家園店）", short: "管氏翅吧", cat: "food",
      lat: 39.87467, lng: 116.45028,
      address: "朝陽區華威里18號・潘家園舊貨市場西北角"
    },
    nanluoguxiang: {
      name: "南鑼鼓巷", short: "南鑼鼓巷", cat: "attraction",
      lat: 39.93577, lng: 116.3969,
      address: "東城區南鑼鼓巷（地鐵南鑼鼓巷站）"
    },
    baqi: {
      name: "八旗烤肉·炙子烤肉（什剎海店）", short: "八旗烤肉", cat: "food",
      lat: 39.9378, lng: 116.3718, approx: true,
      address: "什剎海街道三不老胡同2號（德勝門內大街口）"
    },
    shichahai: {
      name: "什剎海・銀錠橋", short: "什剎海", cat: "attraction",
      lat: 39.9376, lng: 116.3872,
      address: "西城區什剎海前海與後海之間・煙袋斜街西口",
      note: "手作體驗後逛煙袋斜街、後海一帶。"
    },
    gongwangfu: {
      name: "恭王府博物館", short: "恭王府", cat: "attraction",
      lat: 39.93526, lng: 116.38011,
      address: "西城區前海西街17號（北海北站步行約 10 分鐘）",
      note: "週一休館、週二開放；淡季門票約 ¥40，建議提前網上實名預約。"
    },
    houhai: {
      name: "後海酒吧街（銀錠橋一帶）", short: "後海酒吧街", cat: "activity",
      lat: 39.9382, lng: 116.3852, approx: true,
      address: "西城區後海・銀錠橋西側沿湖一帶"
    },
    yaer: {
      name: "鴉兒李記（鴉兒胡同店）", short: "鴉兒李記", cat: "food",
      lat: 39.9395, lng: 116.3848, approx: true,
      address: "西城區鴉兒胡同甲2號（銀錠橋西北行約150米）"
    },
    laoshe: {
      name: "老舍茶館", short: "老舍茶館", cat: "activity",
      lat: 39.89829, lng: 116.38726,
      address: "西城區前門西大街正陽市場3號樓"
    },
    wangfujing: {
      name: "王府井大街（妝造）", short: "王府井", cat: "activity",
      lat: 39.91314, lng: 116.40501, approx: true,
      address: "東城區王府井步行街一帶（地鐵王府井站）"
    },
    wumen: {
      name: "故宮・午門（入口）", short: "午門", cat: "attraction",
      lat: 39.912, lng: 116.3912,
      address: "故宮南門・參觀入口"
    },
    gugong: {
      name: "故宮博物院", short: "故宮", cat: "attraction",
      lat: 39.9174, lng: 116.3908,
      address: "中軸線宮殿群（太和殿—乾清宮一帶）"
    },
    wanchun: {
      name: "萬春金福下午茶（坤寧東院）", short: "萬春金福", cat: "food",
      lat: 39.9193, lng: 116.3914, approx: true,
      address: "故宮坤寧宮東側・坤寧東院"
    },
    shenwumen: {
      name: "神武門（故宮出口）", short: "神武門", cat: "transport",
      lat: 39.92094, lng: 116.39057,
      address: "故宮北門"
    },
    qianmen: {
      name: "前門・正陽門", short: "前門", cat: "attraction",
      lat: 39.89921, lng: 116.39162,
      address: "前門大街北端・正陽門／箭樓"
    },
    siji: {
      name: "四季民福烤鴨店（前門店）", short: "四季民福", cat: "food",
      lat: 39.8945, lng: 116.3915, approx: true,
      address: "西城區大柵欄街1號（大柵欄街與珠寶市街交叉口）"
    },
    universal: {
      name: "北京環球影城", short: "環球影城", cat: "attraction",
      lat: 39.85484, lng: 116.67779,
      address: "通州區環球大道・北京環球度假區"
    },
    harry: {
      name: "哈利·波特禁忌之旅", short: "禁忌之旅", cat: "activity",
      lat: 39.8552, lng: 116.6792, approx: true,
      address: "環球影城・哈利·波特的魔法世界園區"
    },
    threeb: {
      name: "三把掃帚（哈利·波特園區內）", short: "三把掃帚", cat: "food",
      lat: 39.85494, lng: 116.67977,
      address: "環球影城・哈利·波特園區"
    },
    rides: {
      name: "變形金剛・侏羅紀園區", short: "變形金剛／侏羅紀", cat: "activity",
      lat: 39.8536, lng: 116.6762, approx: true,
      address: "環球影城內（火種源爭奪戰、侏羅紀大冒險）"
    },
    quanjude: {
      name: "全聚德（環球城市大道店）", short: "全聚德", cat: "food",
      lat: 39.8498, lng: 116.671, approx: true,
      address: "通州區環球大道1號院3號樓 RD-05（環球城市大道）"
    },
    yiheyuan: {
      name: "頤和園（北宮門入口）", short: "頤和園", cat: "attraction",
      lat: 40.0006, lng: 116.2711, approx: true,
      address: "海淀區・北宮門（地鐵北宮門站旁）",
      note: "路線：北宮門進 → 佛香閣 → 長廊 → 昆明湖 → 新建宮門出。"
    },
    foxiangge: {
      name: "佛香閣", short: "佛香閣", cat: "attraction",
      lat: 39.99783, lng: 116.26798,
      address: "頤和園萬壽山前山"
    },
    xinjiangongmen: {
      name: "頤和園・新建宮門（出口）", short: "新建宮門", cat: "transport",
      lat: 39.9905, lng: 116.2758, approx: true,
      address: "頤和園東南角・昆明湖東岸"
    },
    yunhaiyao: {
      name: "雲海肴·汽鍋雞（西苑龍湖店）", short: "雲海肴", cat: "food",
      lat: 39.997, lng: 116.2885, approx: true,
      address: "海淀區頤和園路208號 龍湖星悅薈 L159（西苑地鐵站附近）"
    },
    wudaoying: {
      name: "五道營胡同", short: "五道營", cat: "attraction",
      lat: 39.94699, lng: 116.40636,
      address: "東城區五道營胡同（地鐵雍和宮站）"
    },
    yonghegong: {
      name: "雍和宮站（地鐵 2／5 號線）", short: "雍和宮站", cat: "transport",
      lat: 39.94793, lng: 116.41154,
      address: "北二環・雍和宮橋"
    },
    guomao: {
      name: "國貿（中國國際貿易中心）", short: "國貿", cat: "attraction",
      lat: 39.91066, lng: 116.45352,
      address: "朝陽區建國門外大街1號・國貿商城",
      note: "國貿站（地鐵 1／10 號線）直達。"
    },
    lanna: {
      name: "蘭納 LANA 泰餐廳（國貿銀泰店）", short: "蘭納 LANA", cat: "food",
      lat: 39.906, lng: 116.4532, approx: true,
      address: "朝陽區建國門外大街2號 北京銀泰中心 3 樓（國貿站 C 口步行約 50 米）"
    },
    mutianyu: {
      name: "慕田峪長城（遊客中心／停車場）", short: "慕田峪長城", cat: "attraction",
      lat: 40.4154, lng: 116.5386,
      address: "懷柔區渤海鎮・慕田峪長城遊客中心（地下停車場）",
      note: "遊客中心搭擺渡車（約 ¥15）到山下纜車站，再搭纜車上 14 號敵樓。門票／纜車票以官方小程式或現場為準。"
    },
    schoolhouse: {
      name: "小園餐廳 The Schoolhouse（北溝村）", short: "小園餐廳", cat: "food",
      lat: 40.4302, lng: 116.5462, approx: true,
      address: "懷柔區渤海鎮北溝村（慕田峪長城山腳，距遊客中心約 2 公里）"
    },
    brickyard: {
      name: "瓦廠酒店 The Brickyard（北溝村）", short: "瓦廠酒店", cat: "food",
      lat: 40.4312, lng: 116.545, approx: true,
      address: "懷柔區渤海鎮北溝村（玻璃房餐廳・咖啡）"
    },
    jinsong: {
      name: "勁松（晚餐現場找店）", short: "勁松", cat: "food",
      lat: 39.8835, lng: 116.4551, approx: true,
      address: "勁松地鐵站周邊"
    },
    tiantan: {
      name: "天壇公園（東門入口）", short: "天壇", cat: "attraction",
      lat: 39.88248, lng: 116.41361,
      address: "東城區天壇東路・天壇東門（地鐵天壇東門站）",
      note: "路線：東門進 → 祈年殿 → 回音壁 → 圜丘 → 南門出。"
    },
    qiniandian: {
      name: "祈年殿", short: "祈年殿", cat: "attraction",
      lat: 39.88225, lng: 116.40662,
      address: "天壇公園・祈谷壇"
    },
    huangqiong: {
      name: "圜丘", short: "圜丘", cat: "attraction",
      lat: 39.8756, lng: 116.40695,
      address: "天壇公園南端（回音壁旁）"
    },
    zhaohengmen: {
      name: "天壇・南門（昭亨門）", short: "天壇南門", cat: "transport",
      lat: 39.87322, lng: 116.40712,
      address: "天壇公園南門・永定門東街"
    },
    nanmen: {
      name: "南門涮肉（天壇店）", short: "南門涮肉", cat: "food",
      lat: 39.8719, lng: 116.4075, approx: true,
      address: "東城區永定門東街東里13號樓（近天壇南門）"
    },
    dashilan: {
      name: "大柵欄", short: "大柵欄", cat: "attraction",
      lat: 39.89454, lng: 116.39024,
      address: "西城區大柵欄街（前門大街西側）"
    },
    yangmeizhu: {
      name: "楊梅竹斜街", short: "楊梅竹斜街", cat: "attraction",
      lat: 39.89419, lng: 116.38585,
      address: "西城區楊梅竹斜街（大柵欄西側）"
    },
    jude: {
      name: "聚德樓飯莊（勁松店）", short: "聚德樓", cat: "food",
      lat: 39.8856, lng: 116.4568, approx: true,
      address: "朝陽區東三環南路乙52號1層（勁松站 B 東北口步行約 370 米）"
    },
    "798": {
      name: "798 藝術區", short: "798", cat: "attraction",
      lat: 39.98281, lng: 116.49048,
      address: "朝陽區酒仙橋路2號・798 藝術區"
    },
    caoqiao: {
      name: "草橋站（轉大興機場線）", short: "草橋站", cat: "transport",
      lat: 39.8461, lng: 116.3426,
      address: "豐台區・地鐵 10／19 號線與大興機場線交會"
    }
  },

  /* ------------------------------------------------------------------ */
  days: [
    {
      date: "2027-01-04", weekday: "一",
      title: "抵達北京 · 簋街夜宵",
      items: [
        { id: "d1-1", time: "20:15", start: "20:15", est: "20:15",
          title: "抵大興機場（AQ1001）", desc: "九元航空 AQ1001：17:05 廣州白雲 T2 起飛 → 20:15 北京大興（3 小時 10 分）\n三人三箱：叫商務車或分兩輛", poi: "pkx" },
        { id: "d1-2", time: "20:40–22:00", start: "20:40", end: "22:00", est: "20:40",
          title: "機場線轉地鐵到瑞貝庭酒店放行李", desc: "大興機場線 → 草橋轉 10 號線 → 勁松站，步行約 10 分鐘到勁松路 1 號\n輕裝出門，別拖行李逛",
          poi: "hotel", via: ["caoqiao"] },
        { id: "d1-3", time: "22:00 後", est: "22:10",
          title: "簋街夜宵", desc: "替代潘家園夜市\n整條街營業到凌晨 2–4 點，部分 24 小時", poi: "guijie" },
        { id: "d1-4", time: "夜宵", est: "22:45",
          title: "管氏翅吧（潘家園店）", desc: "或簋街任一店\n管氏營業到凌晨 03:00，人均 ¥53–80", poi: "guanshi" }
      ],
      tip: "潘家園夜市僅週三／週五／週六開放，週一無夜市，已刪除。"
    },
    {
      date: "2027-01-05", weekday: "二",
      title: "南鑼胡同 + 手作 + 恭王府 + 後海夜色",
      items: [
        { id: "d2-1", time: "10:00", start: "10:00", est: "10:00",
          title: "南鑼鼓巷 + 支巷（1 小時夠）", desc: "主街商業化、人多，行 15–20 分鐘打卡就夠\n重點行支巷：帽兒胡同、雨兒胡同、東棉花胡同、後圓恩寺胡同（靜啲、有老胡同同小店）", poi: "nanluoguxiang" },
        { id: "d2-2", time: "11:30", est: "11:30",
          title: "午餐：八旗烤肉·炙子烤肉（什剎海店）", desc: "人均 ¥90–120，離南鑼鼓巷近；店細常排隊，11:30 前到或先取號", poi: "baqi" },
        { id: "d2-3", time: "13:00", est: "13:00",
          title: "手作體驗（約 1.5 小時）", desc: "南鑼鼓巷／什剎海一帶手作店：掐絲琺瑯、京劇臉譜、剪紙、香牌、陶藝…\n建議提前 1–2 日預約；揀 1–1.5 小時課程，做完啱啱好接下落一個點", poi: "shichahai" },
        { id: "d2-4", time: "14:45", est: "14:45",
          title: "恭王府博物館（王府＋花園，約 1.5 小時）", desc: "清代最大王府之一：西洋門、大戲樓、後花園『福』字碑；冬天人少好影相\n週二開放（週一休館）；淡季門票約 ¥40，建議提前網上預約\n想玩冰可改去什剎海冰場（視天氣開放，門票約 ¥80–120）", poi: "gongwangfu" },
        { id: "d2-5", time: "16:30", est: "16:30",
          title: "後海・銀錠橋・煙袋斜街 黃昏散步", desc: "恭王府行去後海約 10 分鐘；日落約 17:10，湖邊＋老胡同影相\n可坐低飲杯咖啡／熱飲，等天黑", poi: "shichahai" },
        { id: "d2-6", time: "18:00", est: "18:00",
          title: "晚餐：鴉兒李記（鴉兒胡同店）", desc: "人均 ¥50–80；食完行去銀錠橋／後海酒吧街只需 5 分鐘", poi: "yaer" },
        { id: "d2-7", time: "19:15", est: "19:15",
          title: "晚上：後海酒吧街聽 Live Music・湖畔夜景", desc: "由鴉兒李記行 5 分鐘到銀錠橋／後海酒吧街，揀間有 live 歌手嘅酒吧坐低聽歌（一杯飲品約 ¥80–150）\n想再夜啲：沿後海散步、食糖葫蘆炒栗子\n代替方案：三里屯太古里夜遊（的士 25–30 分鐘）／奧林匹克公園鳥巢・水立方夜景（免費，的士約 25 分鐘）", poi: "houhai" }
      ],
      tip: "南鑼鼓巷主街 15–20 分鐘打卡就夠，留時間行支巷同後面行程。恭王府週二開；如果大風太凍，可將恭王府同手作對調，或者改去什剎海冰場（出發前查開放）。夜晚後海好凍，記得帽＋手套。"
    },
    {
      date: "2027-01-06", weekday: "三",
      title: "故宮漢服 + 前門夜景",
      items: [
        { id: "d3-1", time: "07:30", start: "07:30", est: "07:30",
          title: "王府井妝造", poi: "wangfujing" },
        { id: "d3-2", time: "09:00", start: "09:00", est: "09:00",
          title: "午門入故宮", desc: "門票提前 7 天 20:00 搶（12/30 晚上）", poi: "wumen" },
        { id: "d3-3", time: "上午–下午", est: "10:00",
          title: "中軸線 + 東六宮拍照", desc: "只自己拍，不約商業跟拍\n拖尾長袍／披風不能穿入", poi: "gugong" },
        { id: "d3-4", time: "午餐", est: "12:00",
          title: "萬春金福（坤寧宮東院）", desc: "當天 9:00／11:30 線上搶號，一人搶號一人拍照", poi: "wanchun" },
        { id: "d3-5", time: "16:30", start: "16:30", est: "16:30",
          title: "神武門出 → 卸妝換常服", poi: "shenwumen" },
        { id: "d3-6", time: "傍晚", est: "18:00",
          title: "前門拍夜景", desc: "穿厚羽絨服", poi: "qianmen" },
        { id: "d3-7", time: "晚餐", est: "19:15",
          title: "四季民福（前門店）", desc: "提前線上取號，避開 19:00–20:30 高峰", poi: "siji" }
      ],
      tip: "前門後街「前門美食薈」有暖氣帳篷，可順路逛吃，替代原夜市期待。"
    },
    {
      date: "2027-01-07", weekday: "四",
      title: "環球影城",
      items: [
        { id: "d4-1", time: "早起", est: "08:00",
          title: "第一批入園", desc: "門票提前買；營業 09:00–21:00", poi: "universal" },
        { id: "d4-2", time: "入園第一個", est: "09:05",
          title: "哈利·波特禁忌之旅", desc: "先衝", poi: "harry" },
        { id: "d4-3", time: "午餐", est: "11:30",
          title: "三把掃帚（哈利·波特園區內）", desc: "烤雞排骨拼盤 + 冰沙黃油啤酒\n提前小程序取號，錯峰 10 點前或下午 3 點後；點單一次點齊", poi: "threeb" },
        { id: "d4-4", time: "下午", est: "14:00",
          title: "變形金剛火種源 → 侏羅紀大冒險", poi: "rides" },
        { id: "d4-5", time: "晚餐", est: "18:00",
          title: "全聚德（環球城市大道店）", desc: "人均 ¥180–200", poi: "quanjude" },
        { id: "d4-6", time: "晚上", est: "20:30",
          title: "回酒店", poi: "hotel" }
      ]
    },
    {
      date: "2027-01-08", weekday: "五",
      title: "頤和園 + 五道營 + 國貿晚餐",
      items: [
        { id: "d5-1", time: "上午", est: "09:00",
          title: "頤和園", desc: "北宮門進 → 佛香閣 → 長廊 → 昆明湖冰封景 → 新建宮門出",
          poi: "yiheyuan", via: ["foxiangge", "xinjiangongmen"] },
        { id: "d5-2", time: "午餐", est: "12:00",
          title: "雲海肴·汽鍋雞（西苑龍湖店）", desc: "西苑地鐵站附近", poi: "yunhaiyao" },
        { id: "d5-3", time: "下午", est: "14:30",
          title: "五道營胡同咖啡／小店", desc: "798 視體力決定是否砍掉", poi: "wudaoying" },
        { id: "d5-4", time: "傍晚", est: "17:00",
          title: "五道營 → 國貿（地鐵，雍和宮站上車）", desc: "留 40–50 分鐘交通",
          poi: "guomao", via: ["yonghegong"] },
        { id: "d5-5", time: "晚餐", est: "18:15",
          title: "蘭納 LANA 泰餐廳（國貿銀泰店）", desc: "人均 ¥150–200", poi: "lanna" },
        { id: "d5-6", time: "晚上", est: "20:30",
          title: "回勁松", poi: "hotel" }
      ]
    },
    {
      date: "2027-01-09", weekday: "六",
      title: "慕田峪長城・北溝村午餐（打車來回・輕鬆攝影路線）",
      items: [
        { id: "d6-1", time: "08:00", start: "08:00", est: "08:00",
          title: "打車出發去慕田峪（高德／滴滴）", desc: "勁松 → 慕田峪遊客中心約 70 公里、1.5 小時（京承高速）\n快車／專車單程約 ¥200–260（連高速費），3 人分約 ¥70–90／人\n可前一晚用高德打車／滴滴預約；上車講「慕田峪長城遊客中心（地下停車場）」",
          poi: "mutianyu" },
        { id: "d6-2", time: "09:45", est: "09:45",
          title: "慕田峪長城：纜車上 14 號 → 15・16 號影相 → 纜車落",
          desc: "門票約 ¥40–45、纜車雙程約 ¥140、擺渡車約 ¥15（以官方為準）\n路線：遊客中心搭擺渡車 → 山下纜車站 → 纜車上 14 號敵樓 → 平緩行去 15 號（經典大景，最出片）→ 16 號 → 原路折返 14 號 → 纜車落山\n全程約 2–2.5 小時，慢慢影；唔使上 20 號（樓梯多，腳傷唔啱）",
          poi: "mutianyu" },
        { id: "d6-3", time: "12:30", est: "12:30",
          title: "午餐：小園餐廳 The Schoolhouse（北溝村）", desc: "遊客中心 → 北溝村：打車約 5 分鐘（¥12–15），可請餐廳幫手叫車；步行約 25 分鐘（腳傷建議打車）\n長城山腳北溝村，農場到餐桌＋西式，環境靚好出片；人均約 ¥150–250，週六人多建議提前訂位\n其他選擇：① 瓦廠酒店 The Brickyard（同村，西式／早午餐，人均 ¥150–250）② 虹鱒魚農家菜（虹鱒魚一條溝，打車 10 分鐘，人均 ¥80–120）③ 懷柔灶台魚（回程順路，人均 ¥80–130）④ 遊客中心快餐／小食（人均 ¥30–60）⑤ 返市區先食（東直門／勁松）",
          poi: "schoolhouse" },
        { id: "d6-4", time: "14:00", est: "14:00",
          title: "北溝村散步／瓦廠酒店咖啡影相（可選）", desc: "玻璃房瓦廠酒店影相、坐低飲咖啡；腳傷朋友可以休息\n視體力／預算決定，唔想消費可以早啲叫車返市區", poi: "brickyard" },
        { id: "d6-5", time: "15:30", est: "15:30",
          title: "北溝村／遊客中心打車返市區（約 1.5 小時）", desc: "用高德打車／滴滴叫車返勁松：單程約 ¥200–260（連高速費），3 人分約 ¥70–90／人\n山區叫車可能要等 10–15 分鐘，建議 15:15 前開始叫；如冇車可請餐廳幫手，或行去遊客中心出租車候客區\n最平後備：慕巴士直通車（往返約 ¥80／人，要提早網上訂，東直門上落）",
          poi: "hotel" },
        { id: "d6-6", time: "晚餐", est: "18:00",
          title: "勁松／雙井一帶晚餐（現場決定）", desc: "推薦：海底撈（雙井）、局氣（雙井富力廣場）、西貝、紫光園（勁松・京味老字號）\n詳見地點面板「附近餐廳推薦」", poi: "jinsong" }
      ],
      tip: "交通：全程打車（唔包車）——單程約 ¥200–260、來回約 ¥420–520，3 人分約 ¥140–175／人；想再平可考慮慕巴士直通車（往返約 ¥80／人，需早訂）。1 月長城大風、體感可低至 -10°C 以下：羽絨＋帽＋手套＋暖包，着防滑鞋。腳傷朋友全程纜車上落、只行 14–16 號平緩段。大風時纜車可能停開，出發前一晚／當朝喺「慕田峪长城」官方微信小程式睇開放情況。"
    },
    {
      date: "2027-01-10", weekday: "日",
      title: "天壇 + 前門 + 楊梅竹斜街",
      items: [
        { id: "d7-1", time: "上午", est: "09:00",
          title: "天壇", desc: "東門進 → 祈年殿 → 回音壁 → 圜丘 → 南門出\n淡季景點 8:00 開門、16:30 停止進入，上午入園時間充裕",
          poi: "tiantan", via: ["qiniandian", "huangqiong", "zhaohengmen"] },
        { id: "d7-2", time: "午餐", est: "12:00",
          title: "南門涮肉（天壇店）", desc: "人均 ¥100–130，11:30 前到或提前取號", poi: "nanmen" },
        { id: "d7-3", time: "下午", est: "14:00",
          title: "前門大柵欄 → 楊梅竹斜街", desc: "楊梅竹斜街離大柵欄不足 500 米，順路不繞",
          poi: "dashilan", via: ["yangmeizhu"] },
        { id: "d7-4", time: "晚餐", est: "18:00",
          title: "聚德樓（勁松店）", desc: "人均 ¥100–150", poi: "jude" }
      ],
      tip: "週日中午熱門店排隊明顯，儘量錯峰。"
    },
    {
      date: "2027-01-11", weekday: "一",
      title: "返程",
      items: [
        { id: "d8-1", time: "上午", est: "09:30",
          title: "自然醒 → 798 或國貿輕鬆逛到 11:30", poi: "798" },
        { id: "d8-2", time: "11:30", start: "11:30", est: "11:30",
          title: "回酒店取行李", poi: "hotel" },
        { id: "d8-3", time: "12:30–13:00", start: "12:30", end: "13:00", est: "12:30",
          title: "出發去大興機場", desc: "勁松到草橋換大興機場線約 50–60 分鐘，時間非常寬裕",
          poi: "pkx", via: ["caoqiao"] },
        { id: "d8-4", time: "機場", est: "14:30",
          title: "午餐／早午餐：小吊梨湯（人均 ¥94）或麻六記", desc: "小吊梨湯：安檢後二層 C 指廊・麻六記：川味小吃\n不用排隊，出餐快", poi: "pkx" },
        { id: "d8-5", time: "20:30", start: "20:30", est: "20:30",
          title: "起飛（CZ3178）→ 23:40 抵廣州白雲 T2", desc: "南方航空 CZ3178：北京大興 20:30 → 廣州白雲 T2 23:40（3 小時 10 分）", poi: "pkx" }
      ]
    }
  ]
};
