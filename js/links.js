/* =====================================================================
 * 北京行程 2027 — 各景點／餐廳的相關連結
 * ---------------------------------------------------------------------
 * 每個地點（poi id）可以設置：
 *   kw      搜索關鍵字（簡體，用於大眾點評／美團搜索；北京城市代號 = 2）
 *   app     [{ label, url }] 打開手機 App（url = App Store 鏈接；iOS 用 itms-apps:// 開）
 *   web     [{ label, url }] 官方網站
 *   wechat  [{ name, kind: 'miniapp' | 'account', note }]
 *           微信小程序／公眾號：點一下會複製 name 並打開微信，
 *           在微信「搜一搜」貼上就能找到（微信不開放由網頁直接跳轉到小程序，
 *           除非小程序官方自己提供了 wxaurl 鏈接）。
 *
 * 大眾點評：https://m.dianping.com/search/keyword/2/0_<關鍵字>
 * 美團    ：https://i.meituan.com/s/<關鍵字>
 * 兩者都是手機版網頁；iPhone 安裝了 App 的話，通常會經 Universal Link 自動跳轉到 App。
 * ===================================================================== */
window.TRIP_LINKS = {
  /* ---------- 住宿 ---------- */
  hotel: { kw: "瑞贝庭公寓酒店 劲松" },

  /* ---------- 交通 ---------- */
  pkx: {
    kw: "大兴机场",
    web: [{ label: "大興機場官網", url: "https://www.bdia.com.cn/" }],
    wechat: [{ name: "大兴机场", kind: "miniapp", note: "航班動態・室內導航" }]
  },

  /* ---------- 1/4 簋街夜宵 ---------- */
  guijie: { kw: "簋街" },
  guanshi: { kw: "管氏翅吧 潘家园店" },

  /* ---------- 1/5 胡同 + 手作 + 相聲 ---------- */
  nanluoguxiang: { kw: "南锣鼓巷" },
  baqi: { kw: "八旗烤肉 什刹海店" },
  shichahai: { kw: "什刹海" },
  yaer: { kw: "鸦儿李记 后海店" },
  laoshe: {
    kw: "老舍茶馆",
    wechat: [{ name: "老舍茶馆", kind: "account", note: "官方公眾號（相聲場次）" }]
  },
  gongwangfu: {
    kw: "恭王府",
    web: [{ label: "恭王府博物館官網", url: "https://www.pgm.org.cn/" }],
    wechat: [{ name: "恭王府博物馆", kind: "account", note: "官方公眾號（預約・信息）" }]
  },
  houhai: { kw: "后海酒吧街" },

  /* ---------- 1/6 故宮漢服 + 角樓 + 前門夜景 ---------- */
  wangfujing: { kw: "王府井" },
  jiaolou: { kw: "故宫角楼" },
  wumen: {
    kw: "故宫博物院",
    web: [{ label: "故宮博物院官網", url: "https://www.dpm.org.cn/" }],
    wechat: [{ name: "故宫博物院", kind: "miniapp", note: "門票預約・導覽" }]
  },
  gugong: {
    kw: "故宫博物院",
    web: [{ label: "故宮博物院官網", url: "https://www.dpm.org.cn/" }],
    wechat: [{ name: "故宫博物院", kind: "miniapp", note: "門票預約・導覽" }]
  },
  wanchun: { kw: "万春金福 故宫" },
  shenwumen: {
    kw: "故宫博物院",
    web: [{ label: "故宮博物院官網", url: "https://www.dpm.org.cn/" }],
    wechat: [{ name: "故宫博物院", kind: "miniapp", note: "門票預約・導覽" }]
  },
  qianmen: { kw: "前门大街" },
  siji: { kw: "四季民福 前门店" },

  /* ---------- 1/7 環球影城（只保留「打開北京環球度假區 App」；官網／微信小程序已移除） ---------- */
  universal: {
    kw: "北京环球影城",
    app: [{ label: "打開北京環球度假區 App", url: "https://apps.apple.com/cn/app/id1535766300" }]
  },
  harry: {
    app: [{ label: "打開北京環球度假區 App", url: "https://apps.apple.com/cn/app/id1535766300" }]
  },
  threeb: { kw: "三把扫帚 环球影城" },
  rides: {
    app: [{ label: "打開北京環球度假區 App", url: "https://apps.apple.com/cn/app/id1535766300" }]
  },
  quanjude: { kw: "全聚德 环球城市大道" },

  /* ---------- 1/8 頤和園 + 圓明園 + 國貿 ---------- */
  yiheyuan: {
    kw: "颐和园",
    wechat: [
      { name: "畅游公园", kind: "miniapp", note: "北京市屬公園購票" },
      { name: "颐和园", kind: "account", note: "官方公眾號" }
    ]
  },
  foxiangge: {
    wechat: [
      { name: "畅游公园", kind: "miniapp", note: "北京市屬公園購票" },
      { name: "颐和园", kind: "account", note: "官方公眾號" }
    ]
  },
  xinjiangongmen: {
    wechat: [{ name: "畅游公园", kind: "miniapp", note: "北京市屬公園購票" }]
  },
  yuanmingyuan: {
    kw: "圆明园",
    web: [{ label: "圓明園官網", url: "https://www.yuanmingyuanpark.cn/" }],
    wechat: [{ name: "圆明园遗址公园", kind: "account", note: "官方公眾號（購票・導覽）" }]
  },
  yunhaiyao: { kw: "云海肴 西苑龙湖店" },
  wudaoying: { kw: "五道营胡同" },
  yonghegong: { kw: "雍和宫" },
  guomao: { kw: "国贸商城" },
  lanna: { kw: "兰纳泰餐厅 国贸银泰" },

  /* ---------- 1/9 慕田峪長城（取代軍都山滑雪） ---------- */
  mutianyu: {
    kw: "慕田峪长城",
    web: [{ label: "慕田峪長城官網", url: "https://www.mutianyugreatwall.com/" }],
    wechat: [{ name: "慕田峪长城", kind: "miniapp", note: "門票・纜車・開放情況" }]
  },
  schoolhouse: { kw: "小园餐厅 慕田峪" },
  brickyard: { kw: "瓦厂酒店 怀柔" },
  jinsong: { kw: "劲松美食" },

  /* ---------- 1/10 天壇 + 前門 + 國家博物館 + 天安門廣場 ---------- */
  tiantan: {
    kw: "天坛公园",
    wechat: [
      { name: "畅游公园", kind: "miniapp", note: "北京市屬公園購票" },
      { name: "天坛公园", kind: "account", note: "官方公眾號" }
    ]
  },
  qiniandian: {
    wechat: [
      { name: "畅游公园", kind: "miniapp", note: "北京市屬公園購票" },
      { name: "天坛公园", kind: "account", note: "官方公眾號" }
    ]
  },
  huangqiong: {
    wechat: [
      { name: "畅游公园", kind: "miniapp", note: "北京市屬公園購票" },
      { name: "天坛公园", kind: "account", note: "官方公眾號" }
    ]
  },
  zhaohengmen: {
    wechat: [{ name: "畅游公园", kind: "miniapp", note: "北京市屬公園購票" }]
  },
  guobo: {
    kw: "中国国家博物馆",
    web: [{ label: "國家博物館官網", url: "https://www.chnmuseum.cn/" }],
    wechat: [{ name: "中国国家博物馆", kind: "account", note: "官方公眾號（參觀預約）" }]
  },
  tiananmen: { kw: "天安门广场" },
  nanmen: { kw: "南门涮肉 天坛店" },
  dashilan: { kw: "大栅栏" },
  yangmeizhu: { kw: "杨梅竹斜街" },
  jude: { kw: "聚德楼 劲松店" },

  /* ---------- 1/11 返程 ---------- */
  "798": {
    kw: "798艺术区",
    wechat: [{ name: "798艺术区", kind: "account", note: "官方公眾號" }]
  }
};
