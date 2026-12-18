/* 监管机构 / 法规 / 产品 / 参与角色 的速查数据。供「机构速查」「法规速查」「关系图」三个页面共用。 */
(function (root, factory) {
  var data = factory();
  if (typeof module === 'object' && module.exports) { module.exports = data; }
  else {
    root.SIE_AGENCIES = data.agencies;
    root.SIE_LAWS = data.laws;
    root.SIE_PRODUCTS = data.products;
    root.SIE_ROLES = data.roles;
  }
}(typeof self !== 'undefined' ? self : this, function () {

  var agencies = [
    { id: 'sec', cn: '美国证券交易委员会', en: 'U.S. Securities and Exchange Commission', abbr: 'SEC',
      kind: '联邦监管机构',
      duty: '联邦层面证券监管的最高机关，负责证券发行注册、券商与投资顾问注册、市场监管与民事执法。',
      powers: '制定规则；审核注册文件；检查与调查；发出禁止令；追缴与民事罚款；禁止担任上市公司高管。',
      limits: '不管期货（归 CFTC）、不管银行存贷业务（归 Fed/OCC/FDIC）、不管保险（归各州）。',
      laws: ['s33', 's34', 'tia39', 'ica40', 'iaa40', 'sipa'],
      points: ['C16-01', 'C16-18', 'C16-19', 'C16-20'] },

    { id: 'finra', cn: '金融业监管局', en: 'Financial Industry Regulatory Authority', abbr: 'FINRA',
      kind: '自律组织 SRO',
      duty: '美国最大的证券自律组织，监管会员经纪自营商与其注册人员，覆盖交易行为、销售实践、适当性与通信。',
      powers: '制定并执行规则；会员与人员注册；考试（SIE、Series 系列）；检查；纪律处分（罚款、停牌、开除）；仲裁与调解。',
      limits: '不是政府机构、不拿纳税人拨款；对银行的市政债业务执法需与 SEC 配合；不能制定州级规则。',
      laws: ['r2210', 'r2341', 'r3240', 'r3270', 'r3280', 'r4530', 'r4513', 'r3110', 'r2010'],
      points: ['C16-01', 'C16-04', 'C16-20', 'C16-21', 'C16-22', 'C16-24'] },

    { id: 'msrb', cn: '市政证券规则制定委员会', en: 'Municipal Securities Rulemaking Board', abbr: 'MSRB',
      kind: '规则制定机构',
      duty: '专责市政证券的规则制定，保护投资者与公共利益。',
      powers: '制定市政证券的销售、交易、记录与专业人员资格规则（如 G-30 加价披露）。',
      limits: '自己不执法也不处罚——执法由 FINRA（对券商）与 SEC（对银行、市政顾问）分别进行。',
      laws: ['msrb'], points: ['C08-01', 'C08-07'] },

    { id: 'nasaa', cn: '北美证券管理者协会', en: 'North American Securities Administrators Association', abbr: 'NASAA',
      kind: '行业协会',
      duty: '州与属地证券监管者的协会，负责起草州级示范规则。',
      powers: '起草《统一证券法》（Uniform Securities Act）范本与示范规则；培训与协调各州。',
      limits: '不立法、不发牌、不处罚——实际执法者是各州证券专员。',
      laws: ['bluesky'], points: ['C16-02', 'C05-10'] },

    { id: 'state', cn: '州证券专员', en: 'State Securities Administrator', abbr: '',
      kind: '州级监管机构',
      duty: '依各州蓝天法（blue-sky laws）监管州内证券发行与从业者。',
      powers: '注册发行与人员；检查；发禁止令；吊销州注册；民事罚款。',
      limits: '只能管本州事务；不替代联邦注册，也不能豁免联邦要求。',
      laws: ['bluesky'], points: ['C16-02', 'C05-10'] },

    { id: 'fed', cn: '联邦储备委员会', en: 'Board of Governors of the Federal Reserve System', abbr: 'Fed',
      kind: '联邦监管机构',
      duty: '中央银行，同时是保证金信贷规则的制定者。',
      powers: '制定 Regulation T（券商保证金）、Regulation U（银行以证券抵押放贷）、Regulation X（借款方）；设定贴现率与准备金率；公开市场操作。',
      limits: '不监管券商的日常销售行为与适当性（归 FINRA）；不直接给客户开户。',
      laws: ['regt', 'regu', 'regx'], aliases: ['美联储', '中央银行', '央行', '联邦储备系统'], points: ['C12-07', 'C12-08', 'C13-09'] },

    { id: 'fdic', cn: '联邦存款保险公司', en: 'Federal Deposit Insurance Corporation', abbr: 'FDIC',
      kind: '政府公司',
      duty: '为银行存款提供保险，并接管经营失败的银行。',
      powers: '每位存款人每家银行最高 250,000 美元的存款保险；接管与清算失败银行。',
      limits: '不保证券、不保共同基金、不保券商账户，也不保任何市场亏损。',
      laws: [], aliases: ['存款保险公司'], points: ['C16-17', 'C12-11'] },

    { id: 'sipc', cn: '证券投资者保护公司', en: 'Securities Investor Protection Corporation', abbr: 'SIPC',
      kind: '会员制非营利机构',
      duty: '在会员券商破产、客户资产缺失时提供有限补偿。',
      powers: '每位客户最高 500,000 美元（其中现金子限额 250,000 美元）；先转移证券，不足部分以现金补足。',
      limits: '不是政府机构；不保市场亏损、不保未授权交易、不保非证券资产（如商品、外汇）。',
      laws: ['sipa'], aliases: ['投资者保护公司'], points: ['C16-17'] },

    { id: 'treasury', cn: '美国财政部', en: 'U.S. Department of the Treasury', abbr: '',
      kind: '联邦部门',
      duty: '管理联邦财政与国债发行，并通过下属机构执行金融制裁与反洗钱。',
      powers: '拍卖国库券、中期票据与长期国债；OFAC 制定制裁名单；FinCEN 归其管辖。',
      limits: '不监管券商；国债的二级市场交易规则由 FINRA 与 Fed 体系约束。',
      laws: ['bsa'], aliases: ['财政部'], points: ['C07-05', 'C05-04'] },

    { id: 'fincen', cn: '金融犯罪执法网络', en: 'Financial Crimes Enforcement Network', abbr: 'FinCEN',
      kind: '联邦机构（隶属财政部）',
      duty: '执行《银行保密法》，接收并分析反洗钱报告。',
      powers: '制定 BSA/AML 规则；接收 CTR 与 SAR；对违规机构罚款。',
      limits: '不直接监管券商业务；报告义务由 SEC/FINRA 规则落到券商头上。',
      laws: ['bsa'], aliases: ['金融犯罪执法网络'], points: ['C16-12'] },

    { id: 'irs', cn: '美国国税局', en: 'Internal Revenue Service', abbr: 'IRS',
      kind: '联邦机构（隶属财政部）',
      duty: '执行联邦税法，包括证券交易的所得税、退休计划与遗产赠与税。',
      powers: '确定税率与扣除；监管退休计划合规；征收赠与税与遗产税；执行 RMD。',
      limits: '不监管证券发行与交易行为；不对市场操纵执法。',
      laws: ['irc'], aliases: ['国税局'], points: ['C15-01', 'C15-08', 'C15-09', 'C10-03'] },

    { id: 'cftc', cn: '商品期货交易委员会', en: 'Commodity Futures Trading Commission', abbr: 'CFTC',
      kind: '联邦监管机构',
      duty: '监管期货合约与商品期权市场。',
      powers: '审批期货交易所与经纪商；反操纵执法；制定持仓限额。',
      limits: '不管证券与证券期权（证券期权归 SEC）；不管现货商品本身。',
      laws: ['cea'], aliases: ['商品期货交易委员会'], points: ['C11-01'] },

    { id: 'dol', cn: '美国劳工部', en: 'U.S. Department of Labor', abbr: 'DOL',
      kind: '联邦部门',
      duty: '执行 ERISA，监管雇主发起的退休与福利计划。',
      powers: '制定计划受托责任与披露规则；调查违规计划。',
      limits: '不管个人自行开立的 IRA；不制定证券销售规则。',
      laws: ['erisa'], aliases: ['劳工部'], points: ['C15-08'] },

    { id: 'occ', cn: '货币监理署', en: 'Office of the Comptroller of the Currency', abbr: 'OCC',
      kind: '联邦银行监管机构',
      duty: '发放并监管国民银行牌照。',
      powers: '银行设立审批；安全稳健检查；执法行动。',
      limits: '不管证券发行注册与券商销售行为。',
      laws: [], aliases: ['货币监理署'], points: ['C16-02'] }
  ];

  var laws = [
    { id: 's33', cn: '1933 年证券法', en: 'Securities Act of 1933', year: 1933,
      goal: '管一级市场：新证券向公众发行必须注册并披露。',
      content: '发行前提交注册说明书（registration statement）与招股书（prospectus），披露发行人业务、风险与募集用途；虚假陈述可依 17(a) 追责；豁免包括 Reg D、Reg A+、州内发行、Rule 144/144A。',
      agency: 'sec', products: ['stock', 'bond', 'mf', 'cef', 'uit', 'reit', 'dpp'],
      aliases: ['1933年证券法', '1933 年法案'], points: ['C16-18', 'C05-01', 'C05-02', 'C16-23'] },

    { id: 's34', cn: '1934 年证券交易法', en: 'Securities Exchange Act of 1934', year: 1934,
      goal: '管二级市场与持续披露，并设立 SEC。',
      content: '建立 SEC；要求上市公司定期报告（10-K/10-Q/8-K）；禁止操纵与欺诈（10b-5）；规范代理投票、要约收购、卖空（Reg SHO）与券商注册。',
      agency: 'sec', products: ['stock', 'bond', 'opt'],
      aliases: ['1934年证券交易法'], points: ['C16-01', 'C16-13', 'C16-14', 'C06-11'] },

    { id: 'tia39', cn: '1939 年信托契约法', en: 'Trust Indenture Act of 1939', year: 1939,
      goal: '管公司债的契约条款与受托人资格。',
      content: '公开发行的债务证券须有合格受托人（indenture trustee），受托人不得与发行人存在利益冲突；契约须载明违约救济与持有人权利。',
      agency: 'sec', products: ['bond'], aliases: ['1939年信托契约法'], points: ['C07-03', 'C08-02'] },

    { id: 'ica40', cn: '1940 年投资公司法', en: 'Investment Company Act of 1940', year: 1940,
      goal: '管投资公司（基金）的注册、结构与治理。',
      content: '投资公司须向 SEC 注册；分散化要求 75/5/10；董事会至少 40% 为独立董事；12b-1 计划须董事会与独立董事批准并每年复审；顾问合同须股东批准（15(c)）。',
      agency: 'sec', products: ['mf', 'cef', 'uit', 'etf'],
      aliases: ['1940年投资公司法'], points: ['C09-01', 'C09-02', 'C09-06'] },

    { id: 'iaa40', cn: '1940 年投资顾问法', en: 'Investment Advisers Act of 1940', year: 1940,
      goal: '管投资顾问的注册与受托义务。',
      content: '定义看三要件（提供建议、以此为业、收取报酬），注册是结果不是要件；管理资产 1.1 亿美元以上向 SEC 注册，以下向州注册；反欺诈条款适用于所有顾问，不论是否注册。',
      agency: 'sec', products: [], aliases: ['1940年投资顾问法'], points: ['C16-19'] },

    { id: 'sipa', cn: '1970 年证券投资者保护法', en: 'Securities Investor Protection Act of 1970', year: 1970,
      goal: '在券商破产时保护客户资产，设立 SIPC。',
      content: 'SIPC 会员强制加入；客户每人最高 500,000 美元、现金子限额 250,000 美元；清算时先转移证券再补现金。',
      agency: 'sipc', products: ['stock', 'bond', 'mf'], aliases: ['1970年证券投资者保护法'], points: ['C16-17'] },

    { id: 'regt', cn: 'T 条例（初始保证金）', en: 'Regulation T', year: 1934,
      goal: '规定券商向客户提供证券信贷的初始保证金要求。',
      content: '买入证券首次须自付 50%；低于 2,000 美元须全额付款；2,000 至 4,000 美元交 2,000 美元；超过 4,000 美元交 50%；卖空无论金额至少 2,000 美元。维持保证金由 FINRA 规则规定（通常 25%）。',
      agency: 'fed', products: ['margin'], points: ['C12-07', 'C12-08'] },

    { id: 'regu', cn: 'U 条例', en: 'Regulation U', year: 1934,
      goal: '管银行以证券作抵押发放的贷款。',
      content: '银行对用于购买或持有证券的贷款设定保证金比例；目的性贷款须符合要求。',
      agency: 'fed', products: ['margin'], points: ['C12-08'] },

    { id: 'regx', cn: 'X 条例', en: 'Regulation X', year: 1934,
      goal: '管借款方，堵住从非受监管主体借钱的漏洞。',
      content: '借款人不得通过境外或非银行渠道规避 T/U 条例的保证金要求；故意规避属违法。',
      agency: 'fed', products: ['margin'], points: ['C12-08'] },

    { id: 'regbi', cn: '最佳利益条例', en: 'Regulation Best Interest', year: 2020,
      goal: '要求券商在向零售客户推荐证券时以客户最佳利益行事。',
      content: '四项义务：披露、谨慎、利益冲突、合规；不得把不适合的产品推荐给客户；与投资顾问的受托义务在标准上趋近但不等同。',
      agency: 'sec', products: ['stock', 'bond', 'mf', 'annuity'],
      points: ['C12-06', 'C16-09'] },

    { id: 'r10b5', cn: '10b-5 规则', en: 'Rule 10b-5', year: 1942,
      goal: '反欺诈总条款，内幕交易的主要执法依据。',
      content: '禁止在证券买卖中作出重大虚假陈述、遗漏重大事实或从事欺诈行为；内幕交易、操纵、虚假披露都依此追责。',
      agency: 'sec', products: ['stock', 'bond', 'opt'], points: ['C16-13', 'C16-14'] },

    { id: 'r10b10', cn: '10b-10 规则（交易确认）', en: 'Rule 10b-10', year: 1977,
      goal: '规定交易确认的内容与送达时点。',
      content: '须在交易完成时或之前送达（常规交割下即结算日）；须载明证券、数量价格、自营或代理身份、佣金或加价、交易与结算日、与发行人关联；机构可书面放弃但须定期重新确认。',
      agency: 'sec', products: ['stock', 'bond', 'mf'], points: ['C14-13'] },

    { id: 'r144', cn: '144 规则（受限证券转售）', en: 'Rule 144', year: 1972,
      goal: '允许受限证券与控制证券在满足条件时转售。',
      content: '受限证券看取得渠道（未注册的私募），控制证券看持有人是否为关联方；非关联方持有报告公司证券 6 个月、非报告公司 1 年可自由转售；关联方始终受数量（1% 或四周均量）、方式、当前公开信息与 Form 144 约束。',
      agency: 'sec', products: ['stock'], points: ['C16-23'] },

    { id: 'regd', cn: 'D 条例（私募豁免）', en: 'Regulation D', year: 1982,
      goal: '为私募发行提供注册豁免。',
      content: '504 条小额豁免；506(b) 允许合格投资者加有限非合格投资者且不得一般性劝诱；506(c) 允许公开宣传但只能卖给合格投资者并须核实资格；转售仍受限。',
      agency: 'sec', products: ['stock', 'dpp'], points: ['C05-02', 'C05-05'] },

    { id: 'rega', cn: 'A+ 条例（小额公开发行）', en: 'Regulation A+', year: 2015,
      goal: '为小额公开发行提供简化注册通道。',
      content: 'Tier 1 最高 2,000 万美元、Tier 2 最高 7,500 万美元；仍属公开发行，须披露并经 SEC 资格审核，但不是完整注册。',
      agency: 'sec', products: ['stock'], points: ['C16-18', 'C05-02'] },

    { id: 'r147', cn: '147 / 147A 规则（州内发行）', en: 'Rule 147 / 147A', year: 1974,
      goal: '为州内发行提供联邦豁免。',
      content: '发行人须在州内设有主要营业地，且 80% 以上收入、资产、募集资金用途与证券持有人指向该州；转售须在该州内并遵守州法。',
      agency: 'sec', products: ['stock', 'bond'], points: ['C05-10'] },

    { id: 'r2210', cn: '2210 规则（通讯与广告）', en: 'Rule 2210', year: 2016,
      goal: '规范券商对公众的通讯内容与审批流程。',
      content: '分零售通讯（retail communication，25 人以上）、业务往来（correspondence，25 人以下）与机构通讯；零售通讯须由合格注册主管事先书面批准；部分内容须在使用前 10 个工作日向 FINRA 报送；记录保存 3 年。',
      agency: 'finra', products: ['stock', 'bond', 'mf', 'annuity'], points: ['C16-20'] },

    { id: 'r2341', cn: '2341 规则（基金非现金报酬）', en: 'Rule 2341', year: 1999,
      goal: '禁止基金发起人向销售机构提供非现金报酬。',
      content: '唯一开口是培训与教育会议，须同时满足不挂钩销售业绩、地点适当、内容纯教育；以名额换奖励属禁用的销售竞赛。',
      agency: 'finra', products: ['mf'], points: ['C09-11'] },

    { id: 'r3240', cn: '3240 规则（与客户借贷）', en: 'Rule 3240', year: 2002,
      goal: '限制注册代表与客户之间的资金借贷。',
      content: '原则禁止；例外看关系与身份（直系亲属、双方均为注册代表、客户是放贷机构、独立外部业务、公司事先书面批准）；合格投资者身份不构成豁免。',
      agency: 'finra', products: [], points: ['C16-22'] },

    { id: 'r3270', cn: '3270 规则（外部业务活动）', en: 'Rule 3270', year: 1999,
      goal: '要求代表报告有报酬的外部业务活动。',
      content: '从事任何有报酬的外部业务（无论是否涉及证券）须事前书面通知公司并获批准；未披露即构成违规。',
      agency: 'finra', products: [], points: ['C16-21'] },

    { id: 'r3280', cn: '3280 规则（私下交易）', en: 'Rule 3280 (Selling Away)', year: 1999,
      goal: '禁止代表在公司之外私自销售证券。',
      content: '在会员公司之外销售证券须事先获得公司书面批准；仅通知不够。私募与场外产品是高发领域。',
      agency: 'finra', products: ['stock', 'dpp'], points: ['C16-21'] },

    { id: 'r4530', cn: '4530 规则（应报告事项）', en: 'Rule 4530', year: 2011,
      goal: '要求会员公司向 FINRA 报告特定事件。',
      content: '在知悉后 30 天内报告：被起诉、被监管处罚、客户投诉涉及大额金钱、内部人员违规、破产与留置权等。',
      agency: 'finra', products: [], points: ['C16-07'] },

    { id: 'r4513', cn: '4513 规则（投诉记录）', en: 'Rule 4513', year: 2011,
      goal: '要求保存客户投诉记录。',
      content: '书面投诉须登记进投诉日志并记录处理措施；记录保存 4 年，前 2 年须随时可调取。',
      agency: 'finra', products: [], points: ['C16-24'] },

    { id: 'r3110', cn: '3110 规则（监督）', en: 'Rule 3110 (Supervision)', year: 2014,
      goal: '要求公司建立并执行监督体系。',
      content: '书面监督程序、指定主管、年度合规会议、对代表活动的审查；对投诉、外部账户与异常交易设监测。',
      agency: 'finra', products: [], points: ['C16-06'] },

    { id: 'r2010', cn: '2010 规则（适当性）', en: 'Rule 2010 / Suitability', year: 2011,
      goal: '要求推荐与客户情况相匹配。',
      content: '合理基础、客户特定、数量适当三项义务；只约束推荐，不约束客户自主指令。',
      agency: 'finra', products: ['stock', 'bond', 'mf', 'annuity', 'opt'], points: ['C12-06', 'C12-15'] },

    { id: 'regsp', cn: 'S-P 条例（隐私）', en: 'Regulation S-P', year: 2000,
      goal: '保护客户的非公开个人信息。',
      content: '首次合作时与每年提供隐私通知；客户可选择不共享（opt out）；须有书面信息安全措施；例外包括依法披露与联合营销。',
      agency: 'sec', products: [], points: ['C16-16'] },

    { id: 'bsa', cn: '银行保密法 / 反洗钱', en: 'Bank Secrecy Act / AML', year: 1970,
      goal: '防止利用金融体系洗钱与恐怖融资。',
      content: '四项义务：客户识别（CIP）、客户尽职调查（CDD）、交易监测、报告；单一营业日现金超过 10,000 美元报 CTR（15 天内）；可疑行为报 SAR（券商门槛 5,000 美元、30 天内）；禁止向当事人泄露。',
      agency: 'fincen', products: [], points: ['C16-12'] },

    { id: 'itfsea', cn: '1988 年内幕交易与证券欺诈执行法', en: 'Insider Trading and Securities Fraud Enforcement Act', year: 1988,
      goal: '加重内幕交易的民事处罚，并建立赏金制度。',
      content: 'SEC 可处最高三倍获利或避免损失的民事罚款（与一倍追缴并列）；同期交易者可提起民事赔偿；设立举报奖励。',
      agency: 'sec', products: [], points: ['C16-13'] },

    { id: 'regsho', cn: '卖空条例', en: 'Regulation SHO', year: 2005,
      goal: '规范卖空行为，防止裸卖空。',
      content: '卖空前须有借券安排（locate）；交割失败达到阈值触发 close-out；对裸卖空设惩罚性限制。',
      agency: 'sec', products: ['stock', 'opt'], points: ['C14-05'] },

    { id: 'msrb', cn: '市政证券规则（MSRB）', en: 'MSRB Rules', year: 1975,
      goal: '规范市政证券的销售与交易。',
      content: 'G-30 要求对客户披露加价与减价；专业资格（Series 52/53/54）；记录与广告规则。',
      agency: 'msrb', products: ['muni'], points: ['C08-01', 'C08-07'] },

    { id: 'bluesky', cn: '蓝天法', en: 'Blue-Sky Laws', year: 1911,
      goal: '州层面的证券注册与反欺诈。',
      content: '各州对发行与从业者注册、检查与处罚；以 NASAA 起草的《统一证券法》为范本，但各州可自行修改或不采纳。',
      agency: 'state', products: ['stock', 'bond', 'muni'], points: ['C16-02', 'C05-10'] },

    { id: 'irc', cn: '国内税收法典', en: 'Internal Revenue Code', year: 1954,
      goal: '规定证券交易的税务处理与退休账户规则。',
      content: '资本利得与普通所得的区分、洗售规则、成本基础、退休计划供款与提取、RMD、赠与与遗产税。',
      agency: 'irs', products: ['stock', 'bond', 'muni', 'annuity'],
      points: ['C15-01', 'C15-02', 'C15-09', 'C10-03'] },

    { id: 'cea', cn: '商品交易法', en: 'Commodity Exchange Act', year: 1936,
      goal: '监管期货与商品期权。',
      content: '期货合约须在受监管交易所交易；禁止操纵与虚假报告；CFTC 负责执法。',
      agency: 'cftc', products: ['opt'], points: ['C11-01'] },

    { id: 'erisa', cn: '雇员退休收入保障法', en: 'Employee Retirement Income Security Act', year: 1974,
      goal: '规范雇主发起的退休与福利计划。',
      content: '受托责任、计划披露、最低参与与归属标准、禁止交易；由 DOL 与 IRS 共同执行。',
      agency: 'dol', products: [], points: ['C15-08'] }
  ];

  var products = [
    { id: 'stock', cn: '股票', en: 'Common Stock', abbr: '', what: '代表公司所有权，有投票权与剩余索取权。',
      points: ['C06-01'] },
    { id: 'pref', cn: '优先股', en: 'Preferred Stock', abbr: '', what: '固定股息、优先受偿、通常无投票权，价格随利率反向变动。',
      points: ['C06-06'] },
    { id: 'bond', cn: '公司债', en: 'Corporate Bond', abbr: '', what: '公司发行的债务凭证，分有担保与无担保两类。',
      points: ['C07-03'] },
    { id: 'muni', cn: '市政债', en: 'Municipal Bond', abbr: '', what: '州与地方政府发行，分一般责任债与收入债，利息多免联邦税。',
      points: ['C08-01'] },
    { id: 'tsy', cn: '国债', en: 'U.S. Treasury Securities', abbr: '', what: '联邦政府发行，信用最高，按 32 分位报价。',
      points: ['C07-05'] },
    { id: 'mf', cn: '共同基金', en: 'Mutual Fund', abbr: '', what: '开放式投资公司，按净值申购赎回，收取销售费用与管理费。',
      points: ['C09-02', 'C09-04'] },
    { id: 'cef', cn: '封闭式基金', en: 'Closed-End Fund', abbr: '', what: '份额固定，在交易所按市价加佣金买卖。',
      points: ['C09-02'] },
    { id: 'uit', cn: '单位投资信托', en: 'Unit Investment Trust', abbr: 'UIT', what: '固定组合、无董事会、不主动管理，销售费含在公开发行价里。',
      points: ['C09-02', 'C09-06'] },
    { id: 'etf', cn: '交易所交易基金', en: 'Exchange-Traded Fund', abbr: 'ETF', what: '场内交易、可日内买卖，费用低，多用创设赎回机制。',
      points: ['C09-08'] },
    { id: 'annuity', cn: '年金', en: 'Annuity', abbr: '', what: '保险公司产品，分固定与变额，用于长期退休收入。',
      points: ['C09-09', 'C09-10'] },
    { id: 'opt', cn: '期权', en: 'Options', abbr: '', what: '买方有权利、卖方有义务，按行权价在未来买卖标的。',
      points: ['C11-01'] },
    { id: 'dpp', cn: '直接参与计划', en: 'Direct Participation Program', abbr: 'DPP', what: '有限合伙形式，收益与亏损直接穿透给投资者，属被动收入。',
      points: ['C10-01', 'C10-03'] },
    { id: 'reit', cn: '房地产投资信托', en: 'Real Estate Investment Trust', abbr: 'REIT', what: '依税法 Subchapter M，须分配 90% 以上应税收入，不是 1940 年法投资公司。',
      points: ['C10-07'] },
    { id: 'margin', cn: '保证金账户', en: 'Margin Account', abbr: '', what: '客户以证券作抵押借款买证券，受 T 条例与 FINRA 维持保证金约束。',
      points: ['C12-07', 'C12-11'] }
  ];

  var roles = [
    { id: 'bd', cn: '经纪自营商', en: 'Broker-Dealer', abbr: 'BD', what: '代客买卖并可为自营交易，须在 SEC 与 FINRA 注册，受净资本与适当性规则约束。',
      links: ['finra', 'sec', 's34', 'regbi', 'r2010'], points: ['C16-01', 'C14-01'] },
    { id: 'rr', cn: '注册代表', en: 'Registered Representative', abbr: 'RR', what: '代表券商与客户打交道的个人，须持有效执照并通过 U4 登记，行为受 FINRA 规则约束。',
      links: ['finra', 'r2010', 'r2210'], points: ['C16-01', 'C16-20'] },
    { id: 'ia', cn: '投资顾问', en: 'Investment Adviser', abbr: 'IA', what: '以收费为目的提供投资建议的主体，受 1940 年投资顾问法约束，负有受托义务。',
      links: ['sec', 'iaa40', 'regbi'], points: ['C16-19'] },
    { id: 'issuer', cn: '发行人', en: 'Issuer', abbr: '', what: '发行证券筹资的主体，公开发行须依 1933 年法注册或取得豁免。',
      links: ['s33', 'regd', 'stock', 'bond'], points: ['C05-01', 'C16-18'] },
    { id: 'underwriter', cn: '承销商', en: 'Underwriter', abbr: '', what: '从发行人手中买下证券再转售的一方，分包销与尽力代销，承担不同风险。',
      links: ['s33', 'regd', 'stock', 'bond'], points: ['C05-04'] },
    { id: 'syndicate', cn: '承销团', en: 'Syndicate', abbr: '', what: '多家券商为分担大额发行风险而临时组成的团体，由主承销商牵头分配额度。',
      links: ['s33', 'stock', 'bond'], points: ['C05-05'] },
    { id: 'transfer', cn: '过户代理', en: 'Transfer Agent', abbr: '', what: '维护股东名册、办理登记与过户、防止超发的主体，公司可自任或外包。',
      links: ['s34', 'stock'], points: ['C05-11'] },
    { id: 'clearing', cn: '清算机构', en: 'Clearing Corporation', abbr: '', what: '负责交易比对、净额清算与交收的机构，如 DTCC 旗下的 NSCC。',
      links: ['sec', 's34', 'stock'], points: ['C14-11'] },
    { id: 'custodian', cn: '托管人', en: 'Custodian', abbr: '', what: '代客户保管证券与款项的机构，基金资产必须由独立托管人保管。',
      links: ['ica40', 'mf'], points: ['C09-01'] },
    { id: 'marketmaker', cn: '做市商', en: 'Market Maker', abbr: '', what: '持续报出买卖双边价格、为市场提供流动性的主体，须遵守报价与卖空规则。',
      links: ['finra', 'regsho', 'stock'], points: ['C14-05'] },
    { id: 'exchange', cn: '证券交易所', en: 'Securities Exchange', abbr: '', what: '提供集中撮合与上市服务的自律组织，如纽交所与纳斯达克。',
      links: ['sec', 's34', 'stock'], points: ['C14-02'] },
    { id: 'ats', cn: '另类交易系统', en: 'Alternative Trading System', abbr: 'ATS', what: '非交易所的电子撮合平台，须注册为经纪自营商并向 SEC 报备。',
      links: ['sec', 's34', 'stock'], points: ['C14-02'] },
    { id: 'accredited', cn: '合格投资者', en: 'Accredited Investor', abbr: '', what: '满足净资产或收入门槛、可参与私募发行的投资者，与借贷规则无关。',
      links: ['regd', 'r144'], points: ['C14-10'] },
    { id: 'insider', cn: '内部人', en: 'Insider', abbr: '', what: '掌握公司重大非公开信息的高管、董事与大股东，交易受限并须报告持股变动。',
      links: ['r10b5', 'itfsea', 'stock'], points: ['C16-13'] },
    { id: 'lp', cn: '有限合伙人', en: 'Limited Partner', abbr: 'LP', what: '出资但不参与经营的投资人，收入归被动桶，亏损只能抵被动收入。',
      links: ['irc', 'dpp'], points: ['C10-01', 'C10-03'] },
    { id: 'gp', cn: '普通合伙人', en: 'General Partner', abbr: 'GP', what: '发起并管理 DPP 的一方，承担无限责任并收取管理费与业绩分成。',
      links: ['irc', 'dpp'], points: ['C10-01'] },
    { id: 'board', cn: '基金董事会', en: 'Fund Board of Directors', abbr: '', what: '投资公司的治理机构，须有一定比例独立董事，批准 12b-1 计划与顾问合同。',
      links: ['ica40', 'mf'], points: ['C09-01', 'C09-06'] },
    { id: 'fincen_role', cn: '金融犯罪执法网络', en: 'Financial Crimes Enforcement Network', abbr: 'FinCEN',
      what: '财政部下属机构，接收 CTR 与 SAR 申报。', links: ['bsa', 'treasury'], points: ['C16-12'] },
    { id: 'sro', cn: '自律组织', en: 'Self-Regulatory Organization', abbr: 'SRO', what: '在 SEC 监督下制定并执行行业规则的机构，FINRA 与各交易所均属此类。',
      links: ['finra', 'sec', 's34'], points: ['C16-01'] },
    { id: 'agent', cn: '代理身份', en: 'Agency Capacity', abbr: '', what: '券商以客户代理人身份撮合交易，收佣金并披露，与自营身份相对。',
      links: ['finra', 'r10b10', 'stock'], points: ['C14-13'] },
    { id: 'principal', cn: '自营身份', en: 'Principal Capacity', abbr: '', what: '券商以自己名义与客户成交，赚取加价或减价，须在确认书上披露。',
      links: ['finra', 'r10b10', 'bond'], points: ['C14-13'] }
  ];

  return { agencies: agencies, laws: laws, products: products, roles: roles };
}));
