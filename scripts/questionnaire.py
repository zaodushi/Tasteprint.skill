#!/usr/bin/env python3
"""Cold-start preference questionnaire for user-profiler skill.

Opens a browser-based questionnaire and saves results to JSON.
Zero external dependencies — uses only Python standard library.

Usage:
    python questionnaire.py
"""

import argparse
import json
import os
import socket
import sys
import threading
import webbrowser
from datetime import datetime
from http.server import HTTPServer, BaseHTTPRequestHandler

# ─── HTML Template ───────────────────────────────────────────────────────────

HTML_PAGE = r"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>消费偏好问卷</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans SC","PingFang SC",sans-serif;
  background:#f6f5f1;color:#1a1a1a;min-height:100vh;
}
.header{position:fixed;top:0;left:0;right:0;z-index:100;background:#f6f5f1}
.progress-track{height:3px;background:#e5e3de}
.progress-fill{height:3px;background:#3d8b84;width:0%;transition:width 0.4s ease}
.main{max-width:560px;margin:0 auto;padding:20px 20px 80px}
.card{background:#fff;border-radius:16px;padding:32px 28px;box-shadow:0 1px 3px rgba(0,0,0,0.06),0 4px 12px rgba(0,0,0,0.04)}
.card.fade-in{animation:fadeIn 0.3s ease}
@keyframes fadeIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
.q-text{font-size:19px;font-weight:600;line-height:1.5;margin-bottom:24px;color:#1a1a1a}
.q-sub{font-size:14px;color:#999;margin-top:-16px;margin-bottom:24px}
.option-btn{
  display:flex;align-items:center;width:100%;text-align:left;
  padding:13px 16px;margin-bottom:8px;border:2px solid #e8e6e1;border-radius:12px;
  background:#fff;cursor:pointer;font-size:15px;line-height:1.4;color:#1a1a1a;
  transition:all 0.15s ease;position:relative;
}
.option-btn:hover{border-color:#3d8b84;background:#f5faf9}
.option-btn.selected{border-color:#3d8b84;background:#edf5f4}
.option-btn.prev-sel{border-color:#c5d8d6;background:#f8fbfb}
.option-btn.prev-sel::after{content:"\2713";position:absolute;right:14px;color:#3d8b84;font-size:14px}
.option-btn.skip-btn{border-style:dashed;color:#999;font-size:14px;margin-top:4px}
.option-btn.skip-btn:hover{border-color:#bbb;background:#fafaf8}
.emoji{font-size:20px;margin-right:10px;flex-shrink:0;width:28px;text-align:center}
.freetext-input{
  width:100%;min-height:80px;padding:12px 14px;border:2px solid #e8e6e1;border-radius:12px;
  font-size:15px;font-family:inherit;resize:vertical;margin-bottom:16px;outline:none;transition:border-color 0.15s;
}
.freetext-input:focus{border-color:#3d8b84}
.freetext-actions{display:flex;gap:12px;justify-content:flex-end}
.btn-primary{
  background:#3d8b84;color:#fff;border:none;padding:12px 28px;border-radius:10px;
  font-size:15px;font-weight:500;cursor:pointer;transition:background 0.15s;
}
.btn-primary:hover{background:#357d77}
.btn-primary:disabled{background:#b0ccc9;cursor:default}
.btn-secondary{
  background:transparent;color:#666;border:2px solid #ddd;padding:10px 24px;
  border-radius:10px;font-size:15px;cursor:pointer;transition:all 0.15s;
}
.btn-secondary:hover{border-color:#bbb;color:#333}
.summary-item{padding:14px 4px;border-bottom:1px solid #f0efeb;cursor:pointer;border-radius:8px;transition:background 0.15s}
.summary-item:hover{background:#faf9f7}
.summary-q{font-size:13px;color:#999;margin-bottom:3px}
.summary-a{font-size:15px;color:#1a1a1a}
.summary-a.skipped{color:#ccc;font-style:italic}
.summary-hint{text-align:center;color:#bbb;font-size:13px;margin:16px 0 20px}
.summary-actions{display:flex;gap:12px;justify-content:center;margin-top:8px}
.intro-center{text-align:center;padding:20px 0}
.intro-title{font-size:22px;font-weight:700;margin-bottom:12px}
.intro-desc{font-size:15px;color:#666;line-height:1.7;margin-bottom:28px}
.intro-time{display:inline-block;background:#f0efeb;padding:6px 16px;border-radius:20px;font-size:13px;color:#888;margin-bottom:28px}
.platform-help{font-size:14px;color:#777;line-height:1.6;margin:-12px 0 18px}
.platform-actions{display:flex;gap:12px;justify-content:flex-end;margin-top:18px}
</style>
</head>
<body>
<div id="app">
  <div class="header"><div class="progress-track"><div class="progress-fill" id="progress"></div></div></div>
  <div class="main"><div id="container"></div></div>
</div>
<script>
// ── Question Data ──────────────────────────────────────────────
const PLATFORMS = [
  {id:'taobao', label:'淘宝 / 天猫'},
  {id:'jd', label:'京东'},
  {id:'amazon', label:'Amazon'},
  {id:'shopee', label:'Shopee'},
  {id:'xiaohongshu', label:'小红书'},
  {id:'douyin', label:'抖音'},
  {id:'tiktok', label:'TikTok'},
  {id:'bilibili', label:'Bilibili'},
  {id:'youtube', label:'YouTube'},
  {id:'facebook', label:'Facebook'},
  {id:'x', label:'X / Twitter'},
  {id:'linkedin', label:'LinkedIn'},
  {id:'chatgpt', label:'ChatGPT'}
];

const TIME_RANGES = [
  {id:3, label:'最近 3 个月'},
  {id:6, label:'最近 6 个月'},
  {id:12, label:'最近 12 个月（推荐）'},
  {id:24, label:'最近 24 个月'}
];

const Q = {
  q1: {
    text: '过去一年，你的网购大致是哪种情况？',
    options: [
      {id:'self_only', code:'A', text:'几乎都是给自己买'},
      {id:'mostly_self_family', code:'B', text:'自己买为主，偶尔为家人 / 伴侣'},
      {id:'often_family_partner', code:'C', text:'经常需要为家人 / 伴侣购买'},
      {id:'often_gifting', code:'D', text:'经常需要给朋友 / 同事 / 客户挑选礼物'}
    ]
  },
  q1_1: {
    text: '主要送礼对象关系？',
    options: [
      {id:'elders', code:'A', text:'长辈'},
      {id:'peers', code:'B', text:'同辈'},
      {id:'juniors', code:'C', text:'晚辈'},
      {id:'business', code:'D', text:'商务'},
      {id:'mixed', code:'E', text:'混合'}
    ]
  },
  q2: {
    text: '挑一件 500 元以上的非必需品，你的决策习惯更像？',
    options: [
      {id:'maximizer', code:'A', text:'必须比较到找到“最佳选择”才下单'},
      {id:'satisficer', code:'B', text:'找到“足够好的”就行'},
      {id:'impulsive', code:'C', text:'看上眼就下单，不太比较'},
      {id:'category_dependent', code:'D', text:'视品类而定（电子产品仔细，其他随便）'}
    ]
  },
  q3: {
    text: '决定要不要买之前，你最常依赖哪种信息？',
    sub: '选最常用的一项',
    options: [
      {id:'product_specs', code:'A', text:'商品详情页的参数 / 规格 / 成分'},
      {id:'user_reviews', code:'B', text:'真实用户的评论和打分'},
      {id:'kol_reviews', code:'C', text:'测评博主 / KOL / 达人内容'},
      {id:'word_of_mouth', code:'D', text:'朋友、家人的口碑'},
      {id:'price_history', code:'E', text:'价格历史 / 促销节点'}
    ]
  },
  q4: {
    text: '对你不熟悉的新品类或新品牌，你更倾向？',
    options: [
      {id:'early_adopter', code:'A', text:'愿意做尝鲜的那批人'},
      {id:'wait_for_reputation', code:'B', text:'等口碑稳定再考虑'},
      {id:'familiar_brands', code:'C', text:'倾向继续用熟悉的牌子'},
      {id:'try_if_cheap', code:'D', text:'价格够低就愿意试'}
    ]
  },
  q4_1: {
    text: '哪些品类最愿意尝鲜？',
    sub: '多选最多 3 项',
    multiple: true,
    max: 3,
    options: [
      {id:'electronics', code:'A', text:'3C'},
      {id:'fashion', code:'B', text:'时尚'},
      {id:'beauty', code:'C', text:'美妆'},
      {id:'food_beverage', code:'D', text:'食品饮料'},
      {id:'home', code:'E', text:'家居'},
      {id:'sports_outdoor', code:'F', text:'运动户外'},
      {id:'other', code:'G', text:'其他'}
    ]
  },
  q5: {
    text: '购物时，哪种感受对你最有吸引力？',
    options: [
      {id:'self_expression', code:'A', text:'这件东西很独特，能表达“我是谁”'},
      {id:'reliable_safe', code:'B', text:'这件东西稳妥、可靠、不容易出错'},
      {id:'achievement_status', code:'C', text:'这件东西有档次 / 让我有成就感'},
      {id:'ethical_friendly', code:'D', text:'这件东西对环境、工人或动物友好'}
    ]
  },
  q6: {
    text: '如果这个 AI 助手将来帮你购物，你希望它？',
    options: [
      {id:'auto_order', code:'A', text:'直接帮我下单，过程懒得看'},
      {id:'top3_choose', code:'B', text:'给我 Top 3 推荐，我来选'},
      {id:'detailed_compare', code:'C', text:'给我详细对比 / 多个维度，我自己研究'},
      {id:'depends_price_category', code:'D', text:'视价位 / 品类而定（小额自动，大额我来定）'}
    ]
  },
  q6_1: {
    text: '自动下单的价格上限大致是？',
    options: [
      {id:'under_100', code:'A', text:'100 元以下'},
      {id:'100_500', code:'B', text:'100–500'},
      {id:'500_2000', code:'C', text:'500–2000'},
      {id:'over_2000', code:'D', text:'2000 以上'},
      {id:'never_auto', code:'E', text:'都不要自动'}
    ]
  }
};

// ── State ──────────────────────────────────────────────────────
let answers = {};
let flow = ['q1','q2','q3','q4','q5','q6'];
let platformSelection = [];
let dataRangeMonths = 12;
let step = -2;
let backToSummary = false;

function buildFlow() {
  const base = ['q1'];
  if (answers.q1 && answers.q1.id === 'often_gifting') base.push('q1_1');
  base.push('q2','q3','q4');
  if (answers.q4 && answers.q4.id === 'early_adopter') base.push('q4_1');
  base.push('q5','q6');
  if (answers.q6 && answers.q6.id === 'depends_price_category') base.push('q6_1');
  flow = base;
}

function progress(ratio) {
  document.getElementById('progress').style.width = (ratio * 100) + '%';
}

// ── Rendering ──────────────────────────────────────────────────
const box = () => document.getElementById('container');

function showIntro() {
  progress(0);
  box().innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card fade-in';
  card.innerHTML =
    '<div class="intro-center">' +
    '<div style="font-size:36px;margin-bottom:16px">🛒</div>' +
    '<div class="intro-title">消费偏好小问卷</div>' +
    '<div class="intro-desc">帮助我们更好地了解你的购物习惯，<br>以便提供更精准的个性化推荐。<br>请先选择授权平台，再完成 6 道偏好题。</div>' +
    '<div class="intro-time">约 90 秒</div><br><br>' +
    '<button class="btn-primary" id="startBtn" style="padding:14px 48px;font-size:16px">开始</button>' +
    '</div>';
  box().appendChild(card);
  document.getElementById('startBtn').onclick = () => { step = -2; showStep(); };
}

function showStep() {
  if (step === -2) { showPlatformSelection(); return; }
  if (step === -1) { showTimeRangeSelection(); return; }
  if (step >= flow.length) { showSummary(); return; }
  const qid = flow[step];
  progress((step + 3) / (flow.length + 3));

  const q = Q[qid];
  const prev = answers[qid];

  box().innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card fade-in';

  const h = document.createElement('h2');
  h.className = 'q-text';
  h.textContent = q.text;
  card.appendChild(h);

  if (q.sub) {
    const sub = document.createElement('p');
    sub.className = 'q-sub';
    sub.textContent = q.sub;
    card.appendChild(sub);
  }

  q.options.forEach(opt => {
    const btn = document.createElement('button');
    let cls = 'option-btn';
    if (q.multiple && Array.isArray(prev) && prev.some(item => item.id === opt.id)) cls += ' selected';
    if (!q.multiple && prev && prev.id === opt.id) cls += ' prev-sel';
    btn.className = cls;

    const em = document.createElement('span');
    em.className = 'emoji';
    em.textContent = opt.code;
    const tx = document.createElement('span');
    tx.textContent = opt.text;
    btn.appendChild(em);
    btn.appendChild(tx);

    btn.onclick = () => {
      if (q.multiple) {
        const current = Array.isArray(answers[qid]) ? answers[qid] : [];
        if (current.some(item => item.id === opt.id)) {
          answers[qid] = current.filter(item => item.id !== opt.id);
          btn.classList.remove('selected');
        } else {
          if (q.max && current.length >= q.max) {
            alert('最多选择 ' + q.max + ' 项');
            return;
          }
          answers[qid] = current.concat([{id:opt.id, code:opt.code, label:opt.code + '. ' + opt.text}]);
          btn.classList.add('selected');
        }
        return;
      }

      document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected','prev-sel'));
      btn.classList.add('selected');
      answers[qid] = {id:opt.id, code:opt.code, label:opt.code + '. ' + opt.text};
      if (qid === 'q1' || qid === 'q4' || qid === 'q6') buildFlow();
      setTimeout(() => {
        if (backToSummary) { backToSummary = false; showSummary(); }
        else { step++; showStep(); }
      }, 280);
    };
    card.appendChild(btn);
  });

  if (q.multiple) {
    const acts = document.createElement('div');
    acts.className = 'freetext-actions';
    const next = document.createElement('button');
    next.className = 'btn-primary';
    next.textContent = '下一步';
    next.onclick = () => {
      if (!Array.isArray(answers[qid]) || answers[qid].length === 0) {
        alert('请至少选择一项');
        return;
      }
      if (backToSummary) { backToSummary = false; showSummary(); }
      else { step++; showStep(); }
    };
    acts.appendChild(next);
    card.appendChild(acts);
  }

  box().appendChild(card);
}

function showPlatformSelection() {
  progress(1 / (flow.length + 3));
  box().innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card fade-in';

  const h = document.createElement('h2');
  h.className = 'q-text';
  h.textContent = '你允许我们收集哪些平台的信息来建立用户画像？';
  card.appendChild(h);

  const help = document.createElement('p');
  help.className = 'platform-help';
  help.textContent = '请选择你愿意授权的平台。之后只会尝试这些平台；如果某个平台没有登录，系统会再问你是登录还是跳过。';
  card.appendChild(help);

  PLATFORMS.forEach(platform => {
    const btn = document.createElement('button');
    btn.className = 'option-btn' + (platformSelection.includes(platform.id) ? ' selected' : '');
    btn.textContent = platform.label;
    btn.onclick = () => {
      if (platformSelection.includes(platform.id)) {
        platformSelection = platformSelection.filter(id => id !== platform.id);
        btn.classList.remove('selected');
      } else {
        platformSelection.push(platform.id);
        btn.classList.add('selected');
      }
    };
    card.appendChild(btn);
  });

  const acts = document.createElement('div');
  acts.className = 'platform-actions';

  const next = document.createElement('button');
  next.className = 'btn-primary';
  next.textContent = '下一步';
  next.onclick = () => {
    if (platformSelection.length === 0) {
      alert('请至少选择一个授权平台；如果暂时不想授权平台，可以关闭问卷并取消画像建立。');
      return;
    }
    if (backToSummary) { backToSummary = false; showSummary(); }
    else { step = -1; showStep(); }
  };

  acts.appendChild(next);
  card.appendChild(acts);
  box().appendChild(card);
}

function showTimeRangeSelection() {
  progress(2 / (flow.length + 3));
  box().innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card fade-in';

  const h = document.createElement('h2');
  h.className = 'q-text';
  h.textContent = '收集最近多久的数据？';
  card.appendChild(h);

  const help = document.createElement('p');
  help.className = 'platform-help';
  help.textContent = '默认建议最近 12 个月，通常足够反映购买习惯，又不会让早期偏好过度影响画像。';
  card.appendChild(help);

  TIME_RANGES.forEach(range => {
    const btn = document.createElement('button');
    btn.className = 'option-btn' + (dataRangeMonths === range.id ? ' prev-sel' : '');
    btn.textContent = range.label;
    btn.onclick = () => {
      dataRangeMonths = range.id;
      document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected','prev-sel'));
      btn.classList.add('selected');
      setTimeout(() => {
        if (backToSummary) { backToSummary = false; showSummary(); }
        else { step = 0; showStep(); }
      }, 280);
    };
    card.appendChild(btn);
  });

  box().appendChild(card);
}

function showSummary() {
  progress(1);
  box().innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card fade-in';

  const h = document.createElement('h2');
  h.className = 'q-text';
  h.textContent = '确认你的回答';
  card.appendChild(h);

  const platformItem = document.createElement('div');
  platformItem.className = 'summary-item';
  platformItem.onclick = () => { step = -2; backToSummary = true; showStep(); };
  const platformQ = document.createElement('div');
  platformQ.className = 'summary-q';
  platformQ.textContent = '授权收集的平台';
  const platformA = document.createElement('div');
  platformA.className = platformSelection.length ? 'summary-a' : 'summary-a skipped';
  platformA.textContent = platformSelection.length
    ? PLATFORMS.filter(p => platformSelection.includes(p.id)).map(p => p.label).join('、')
    : '（未选择平台）';
  platformItem.appendChild(platformQ);
  platformItem.appendChild(platformA);
  card.appendChild(platformItem);

  const rangeItem = document.createElement('div');
  rangeItem.className = 'summary-item';
  rangeItem.onclick = () => { step = -1; backToSummary = true; showStep(); };
  const rangeQ = document.createElement('div');
  rangeQ.className = 'summary-q';
  rangeQ.textContent = '数据时间范围';
  const rangeA = document.createElement('div');
  rangeA.className = 'summary-a';
  rangeA.textContent = TIME_RANGES.find(r => r.id === dataRangeMonths).label;
  rangeItem.appendChild(rangeQ);
  rangeItem.appendChild(rangeA);
  card.appendChild(rangeItem);

  flow.forEach((qid, i) => {
    const q = Q[qid];
    const a = answers[qid];

    const item = document.createElement('div');
    item.className = 'summary-item';
    item.onclick = () => { step = i; backToSummary = true; showStep(); };

    const ql = document.createElement('div');
    ql.className = 'summary-q';
    ql.textContent = q.text;

    const al = document.createElement('div');
    if (!a || (Array.isArray(a) && a.length === 0)) {
      al.className = 'summary-a skipped';
      al.textContent = '（未回答）';
    } else if (typeof a === 'string') {
      al.className = 'summary-a';
      al.textContent = a;
    } else if (Array.isArray(a)) {
      al.className = 'summary-a';
      al.textContent = a.map(item => item.label).join('、');
    } else {
      al.className = 'summary-a';
      al.textContent = a.label;
    }

    item.appendChild(ql);
    item.appendChild(al);
    card.appendChild(item);
  });

  const hint = document.createElement('p');
  hint.className = 'summary-hint';
  hint.textContent = '点击任意一项可以修改';
  card.appendChild(hint);

  const acts = document.createElement('div');
  acts.className = 'summary-actions';

  const redo = document.createElement('button');
  redo.className = 'btn-secondary';
  redo.textContent = '重新填写';
  redo.onclick = () => { answers = {}; platformSelection = []; dataRangeMonths = 12; buildFlow(); step = -2; showStep(); };

  const submit = document.createElement('button');
  submit.className = 'btn-primary';
  submit.textContent = '提交';
  submit.onclick = doSubmit;

  acts.appendChild(redo);
  acts.appendChild(submit);
  card.appendChild(acts);
  box().appendChild(card);
}

async function doSubmit() {
  const out = {};
  const unanswered = [];

  flow.forEach(qid => {
    const key = qid.toUpperCase().replace('_', '.');

    const a = answers[qid];
    if (!a || (Array.isArray(a) && a.length === 0)) {
      unanswered.push(key);
    } else if (typeof a === 'string') {
      out[key] = a;
    } else if (Array.isArray(a)) {
      out[key] = a.map(item => ({id: item.id, code: item.code, label: item.label}));
    } else {
      out[key] = {id: a.id, code: a.code, label: a.label};
    }
  });

  const payload = {
    authorized_platforms: platformSelection,
    data_range_months: dataRangeMonths,
    branch_triggers: {
      'Q1.1': flow.includes('q1_1'),
      'Q4.1': flow.includes('q4_1'),
      'Q6.1': flow.includes('q6_1')
    },
    answers: out,
    unanswered: unanswered
  };

  try {
    const r = await fetch('/submit', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload)
    });
    if (r.ok) showDone();
    else alert('Submit failed, please try again.');
  } catch(e) {
    alert('Submit failed, please try again.');
  }
}

function showDone() {
  box().innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card fade-in';
  card.innerHTML =
    '<div class="intro-center">' +
    '<div style="font-size:48px;margin-bottom:16px">&#10003;</div>' +
    '<div class="intro-title">问卷已提交</div>' +
    '<div class="intro-desc" style="color:#999">你可以关闭此页面了</div>' +
    '</div>';
  box().appendChild(card);
}

// ── Init ───────────────────────────────────────────────────────
showIntro();
</script>
</body>
</html>"""

# ─── HTTP Server ─────────────────────────────────────────────────────────────

class _Handler(BaseHTTPRequestHandler):
    result = None

    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write(HTML_PAGE.encode('utf-8'))

    def do_POST(self):
        if self.path == '/submit':
            length = int(self.headers.get('Content-Length', 0))
            body = self.rfile.read(length)
            _Handler.result = json.loads(body.decode('utf-8'))
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{"status":"ok"}')
            threading.Thread(target=self.server.shutdown, daemon=True).start()
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        pass


def _free_port():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


def _status_path(output):
    out_dir = os.path.dirname(output) or '.'
    return os.path.join(out_dir, '.questionnaire-in-progress.json')


def _is_nonempty_file(path):
    return os.path.exists(path) and os.path.getsize(path) > 0


def _pid_is_running(pid):
    if not pid:
        return False
    try:
        os.kill(int(pid), 0)
        return True
    except (OSError, ValueError):
        return False


def _read_status(path):
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError):
        return None


def _write_status(path, payload):
    status_dir = os.path.dirname(path)
    if status_dir:
        os.makedirs(status_dir, exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)


def _remove_status(path):
    try:
        os.remove(path)
    except FileNotFoundError:
        pass


# ─── Main ────────────────────────────────────────────────────────────────────

def main():
    skill_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    default_output = os.path.join(skill_root, 'openclaw', 'cold-start-questionnaire.json')

    parser = argparse.ArgumentParser(description='Cold-start preference questionnaire')
    parser.add_argument(
        '--output',
        default=default_output,
        help='Path to save the JSON result. Defaults to <skill-root>/openclaw/cold-start-questionnaire.json.'
    )
    parser.add_argument(
        '--platform-consent-output',
        help='Path to save authorized platforms config. Defaults to platform-consent.json next to --output.'
    )
    args = parser.parse_args()

    platform_consent_output = args.platform_consent_output
    if not platform_consent_output:
        output_dir = os.path.dirname(args.output) or '.'
        platform_consent_output = os.path.join(output_dir, 'platform-consent.json')

    status_path = _status_path(args.output)

    if _is_nonempty_file(args.output) and _is_nonempty_file(platform_consent_output):
        print(f'Questionnaire already completed: {args.output}')
        print(f'Platform consent already saved: {platform_consent_output}')
        _remove_status(status_path)
        return

    existing_status = _read_status(status_path)
    if existing_status and _pid_is_running(existing_status.get('pid')):
        print('Questionnaire already in progress.')
        print(f'URL: {existing_status.get("url", "(unknown)")}')
        print(f'Status file: {status_path}')
        return
    if existing_status:
        print(f'Removing stale questionnaire status: {status_path}')
        _remove_status(status_path)

    port = _free_port()
    server = HTTPServer(('127.0.0.1', port), _Handler)

    url = f'http://127.0.0.1:{port}'
    _write_status(status_path, {
        'status': 'in_progress',
        'url': url,
        'port': port,
        'pid': os.getpid(),
        'output': args.output,
        'started_at': datetime.now().isoformat(),
    })

    print(f'Questionnaire ready at {url}')
    print(f'Status file: {status_path}')
    webbrowser.open(url)
    print('Waiting for submission... (press Ctrl+C to cancel)')

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nCancelled.')
        _remove_status(status_path)
        sys.exit(1)

    if _Handler.result:
        result = _Handler.result
        result['completed_at'] = datetime.now().isoformat()
        platform_consent = {
            'authorized_platforms': result.get('authorized_platforms', []),
            'data_range_months': result.get('data_range_months', 12),
            'last_updated': datetime.now().date().isoformat(),
            'source': 'cold-start-questionnaire'
        }

        out_dir = os.path.dirname(args.output)
        if out_dir:
            os.makedirs(out_dir, exist_ok=True)
        platform_out_dir = os.path.dirname(platform_consent_output)
        if platform_out_dir:
            os.makedirs(platform_out_dir, exist_ok=True)

        with open(args.output, 'w', encoding='utf-8') as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        with open(platform_consent_output, 'w', encoding='utf-8') as f:
            json.dump(platform_consent, f, ensure_ascii=False, indent=2)

        _remove_status(status_path)
        print(f'Saved to {args.output}')
        print(f'Saved platform consent to {platform_consent_output}')
    else:
        _remove_status(status_path)
        print('No data received.')
        sys.exit(1)


if __name__ == '__main__':
    main()
