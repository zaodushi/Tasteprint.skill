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
.card-nav{display:flex;align-items:center;justify-content:space-between;margin:-10px 0 14px}
.nav-icon{
  width:36px;height:36px;border:1px solid #e1ded7;border-radius:50%;background:#fff;
  color:#666;font-size:20px;line-height:1;cursor:pointer;transition:all 0.15s;
}
.nav-icon:hover{border-color:#3d8b84;color:#2f6f69;background:#f5faf9}
.nav-spacer{width:36px;height:36px;display:block}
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
.preset-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
.preset-btn{
  border:1px solid #d8d5ce;background:#faf9f7;color:#555;border-radius:999px;
  padding:7px 11px;font-size:13px;cursor:pointer;transition:all 0.15s;
}
.preset-btn:hover{border-color:#3d8b84;color:#2f6f69;background:#f5faf9}
.platform-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.platform-grid .option-btn{margin-bottom:0;padding:11px 12px}
.platform-actions{display:flex;gap:12px;justify-content:flex-end;margin-top:18px}
@media (max-width:520px){.platform-grid{grid-template-columns:1fr}}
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

const PLATFORM_PRESETS = [
  {id:'shopping', label:'常见购物', ids:['taobao','jd','amazon','shopee']},
  {id:'content', label:'内容 / 种草', ids:['xiaohongshu','douyin','tiktok','bilibili','youtube']},
  {id:'social', label:'社交 / 职业', ids:['facebook','x','linkedin']},
  {id:'all', label:'全选', ids:PLATFORMS.map(p => p.id)}
];

const QUESTIONNAIRE_META = {
  version: 'lit-lite-2026-06',
  mode: 'cold_start_micro_questionnaire',
  design_note: 'A short preference-elicitation interview. Answers are self-reported priors to corroborate against behavior history, not psychometric scores.',
  literature_basis: [
    {
      id: 'CSI',
      citation: 'Sproles & Kendall (1986), Consumer Styles Inventory, Journal of Consumer Affairs, doi:10.1111/j.1745-6606.1986.tb00382.x',
      use: 'Decision-style cues: quality, value/price, brand loyalty, novelty, impulse, and overchoice.'
    },
    {
      id: 'TCV_PERVAL',
      citation: 'Sheth, Newman & Gross (1991), Theory of Consumption Values, Journal of Business Research, doi:10.1016/0148-2963(91)90050-8; Sweeney & Soutar (2001), PERVAL, Journal of Retailing, doi:10.1016/S0022-4359(01)00041-0',
      use: 'Value cues: functional, price/value, emotional, social, epistemic, and ethical/contextual value.'
    },
    {
      id: 'ABC',
      citation: 'Attitude-Behavior-Context model in consumer and sustainability behavior research.',
      use: 'Context cues: recipient, price tier, category, risk, and situation can moderate observed behavior.'
    },
    {
      id: 'RECSYS_COLD_START',
      citation: 'Rashid et al. (2002), Getting to know you: Learning new user preferences in recommender systems; active-learning cold-start literature.',
      use: 'Ask a few high-information questions to reduce user effort while improving initial recommendations.'
    }
  ]
};

const Q = {
  q1: {
    text: '过去一年，你网购时更常是在替谁做决定？',
    sub: '帮助区分“自己的偏好”和“替别人买”的历史记录',
    construct: 'purchase_context',
    basis: ['ABC', 'behavior_history_reconciliation'],
    evidence_use: 'Use this to avoid turning gift, family, or work purchases into personal taste without support.',
    options: [
      {id:'mostly_self', code:'A', text:'主要给自己买', tags:['context:self_use']},
      {id:'self_plus_household', code:'B', text:'自己为主，也常替家人 / 伴侣买', tags:['context:self_use','context:household']},
      {id:'often_for_others', code:'C', text:'经常替别人挑：家人、朋友或礼物', tags:['context:recipient_mix','context:gifting']},
      {id:'depends_on_task', code:'D', text:'场景差异很大，推荐时最好先问用途 / 对象', tags:['context:conditional','agent:ask_recipient']}
    ]
  },
  q2: {
    text: '面对 500 元以上、不是刚需的东西，你通常怎么做决定？',
    construct: 'decision_style',
    basis: ['CSI'],
    evidence_use: 'Cross-check against browsing depth, favorites-to-purchase conversion, price checks, brand repeat, and time-to-buy.',
    options: [
      {id:'quality_first', code:'A', text:'先看质量 / 可靠性，愿意多比较', tags:['csi:quality_conscious','csi:perfectionistic']},
      {id:'value_first', code:'B', text:'先看性价比 / 促销，觉得值才买', tags:['csi:price_value_conscious']},
      {id:'trusted_brand_first', code:'C', text:'偏向熟悉品牌或常买店铺', tags:['csi:habitual','csi:brand_loyal']},
      {id:'novelty_design_first', code:'D', text:'新鲜、有设计感或被种草会明显加分', tags:['csi:novelty_fashion','csi:recreational']},
      {id:'quick_impulse', code:'E', text:'看中就快下单，不想研究太久', tags:['csi:impulsive','effort:low']},
      {id:'overchoice_shortlist', code:'F', text:'选择太多会累，希望先缩到少数几个', tags:['csi:confused_by_overchoice','agent:shortlist']}
    ]
  },
  q3: {
    text: '买前最能改变你判断的证据是？',
    sub: '选最常用的一项',
    construct: 'evidence_preference',
    basis: ['information_search', 'RECSYS_COLD_START'],
    evidence_use: 'Compare with review reading, saved evaluations, creator follows, support/return checks, and price-history behavior.',
    options: [
      {id:'specs_materials', code:'A', text:'参数、材质、成分、规格', tags:['evidence:specs','evidence:functional']},
      {id:'user_reviews', code:'B', text:'普通用户评论、追评、差评', tags:['evidence:user_reviews','risk:social_proof']},
      {id:'expert_kol_reviews', code:'C', text:'专业测评 / KOL / 教程', tags:['evidence:expert_or_creator']},
      {id:'word_of_mouth', code:'D', text:'朋友或家人的实际体验', tags:['evidence:word_of_mouth','context:social']},
      {id:'price_after_sales', code:'E', text:'价格走势、历史低价、售后规则', tags:['evidence:price_history','risk:after_sales']}
    ]
  },
  q4: {
    text: '什么会让你觉得一件商品“很值得”？',
    construct: 'consumption_value',
    basis: ['TCV_PERVAL'],
    evidence_use: 'Use as a value prior, then verify through attributes of purchased/saved products and review language.',
    options: [
      {id:'functional_reliable', code:'A', text:'好用耐用，解决问题省心', tags:['value:functional','value:quality_performance']},
      {id:'money_well_spent', code:'B', text:'同样预算买得更划算', tags:['value:price_value']},
      {id:'emotional_aesthetic', code:'C', text:'外观、手感、氛围让我喜欢', tags:['value:emotional','value:aesthetic']},
      {id:'social_fit', code:'D', text:'符合身份、场合，或送礼体面', tags:['value:social','context:occasion']},
      {id:'learn_or_try_new', code:'E', text:'带来新知识、新体验或新玩法', tags:['value:epistemic','novelty:curiosity']},
      {id:'ethical_friendly', code:'F', text:'环保，或成分 / 产地 / 劳动更友好', tags:['value:ethical','value:social_responsibility']}
    ]
  },
  q5: {
    text: '遇到不熟悉的新品牌或新品类，你更接近？',
    construct: 'risk_and_novelty_context',
    basis: ['ABC', 'TCV_PERVAL', 'CSI'],
    evidence_use: 'Check whether novelty varies by category, price, warranty, review density, and existing brand loyalty.',
    options: [
      {id:'cheap_can_try', code:'A', text:'便宜小额可以试，大额会谨慎', tags:['risk:price_tiered','context:budget_sensitive']},
      {id:'wait_for_reviews', code:'B', text:'等评价稳定、售后清楚再买', tags:['risk:averse','evidence:user_reviews']},
      {id:'pain_point_match', code:'C', text:'如果痛点刚好匹配，我愿意尝鲜', tags:['novelty:need_driven','value:functional']},
      {id:'familiar_unless_better', code:'D', text:'除非明显更好，否则继续买熟悉的', tags:['risk:status_quo','csi:habitual']},
      {id:'category_dependent', code:'E', text:'这很看品类，推荐时最好先问我', tags:['context:category_dependent','agent:ask_category']}
    ]
  },
  q6: {
    text: '让 AI 帮你推荐时，你希望默认怎么呈现？',
    construct: 'assistant_interaction_preference',
    basis: ['RECSYS_COLD_START', 'choice_overload'],
    evidence_use: 'This is mainly an interface preference; use it directly unless the user corrects it.',
    options: [
      {id:'one_best_safe', code:'A', text:'直接给 1 个最稳选择和理由', tags:['agent:one_best','effort:low','explanation:brief']},
      {id:'top3_choose', code:'B', text:'给 Top 3，各自适合谁', tags:['agent:top3','explanation:moderate']},
      {id:'comparison_table', code:'C', text:'给对比表，我自己研究', tags:['agent:compare_table','explanation:detailed']},
      {id:'ask_context_first', code:'D', text:'先问预算、用途、对象，再推荐', tags:['agent:ask_context','context:important']},
      {id:'depends_price', code:'E', text:'小额可快推，大额必须解释取舍', tags:['agent:price_tiered','explanation:tradeoffs']}
    ]
  }
};

// ── State ──────────────────────────────────────────────────────
let answers = {};
let flow = Object.keys(Q);
let platformSelection = [];
let dataRangeMonths = 12;
let step = -2;
let backToSummary = false;

function buildFlow() {
  flow = Object.keys(Q);
}

function progress(ratio) {
  document.getElementById('progress').style.width = (ratio * 100) + '%';
}

// ── Rendering ──────────────────────────────────────────────────
const box = () => document.getElementById('container');

function addCardNav(card, opts) {
  const nav = document.createElement('div');
  nav.className = 'card-nav';

  if (opts && opts.back) {
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'nav-icon';
    back.innerHTML = '&#8592;';
    back.title = '返回上一页';
    back.setAttribute('aria-label', '返回上一页');
    back.onclick = opts.back;
    nav.appendChild(back);
  } else {
    const spacer = document.createElement('span');
    spacer.className = 'nav-spacer';
    nav.appendChild(spacer);
  }

  if (opts && opts.skip) {
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'nav-icon';
    skip.innerHTML = '&#8594;';
    skip.title = opts.skipTitle || '跳过';
    skip.setAttribute('aria-label', opts.skipTitle || '跳过');
    skip.onclick = opts.skip;
    nav.appendChild(skip);
  } else {
    const spacer = document.createElement('span');
    spacer.className = 'nav-spacer';
    nav.appendChild(spacer);
  }

  card.appendChild(nav);
}

function goBack() {
  if (backToSummary) {
    backToSummary = false;
    showSummary();
    return;
  }
  if (step === -2) {
    showIntro();
    return;
  }
  if (step === -1) {
    step = -2;
    showStep();
    return;
  }
  if (step === 0) {
    step = -1;
    showStep();
    return;
  }
  if (step > 0) {
    step--;
    showStep();
  }
}

function skipCurrent() {
  if (step === -1) {
    if (backToSummary) {
      backToSummary = false;
      showSummary();
    } else {
      step = 0;
      showStep();
    }
    return;
  }

  if (step >= 0 && step < flow.length) {
    delete answers[flow[step]];
    if (backToSummary) {
      backToSummary = false;
      showSummary();
    } else {
      step++;
      showStep();
    }
  }
}

function showIntro() {
  progress(0);
  box().innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card fade-in';
  card.innerHTML =
    '<div class="intro-center">' +
    '<div style="font-size:36px;margin-bottom:16px">🛒</div>' +
    '<div class="intro-title">消费偏好小问卷</div>' +
    '<div class="intro-desc">先选授权平台和时间范围，<br>再完成 6 个快选题。<br>回答会和历史数据互相验证，不会单独当成结论。</div>' +
    '<div class="intro-time">约 60 秒</div><br><br>' +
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
  addCardNav(card, {back: goBack, skip: skipCurrent, skipTitle: '跳过本题'});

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
          answers[qid] = current.concat([{id:opt.id, code:opt.code, label:opt.code + '. ' + opt.text, tags:opt.tags || []}]);
          btn.classList.add('selected');
        }
        return;
      }

      document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected','prev-sel'));
      btn.classList.add('selected');
      answers[qid] = {id:opt.id, code:opt.code, label:opt.code + '. ' + opt.text, tags:opt.tags || []};
      buildFlow();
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

function syncPlatformButtons() {
  document.querySelectorAll('[data-platform-id]').forEach(btn => {
    const id = btn.getAttribute('data-platform-id');
    btn.classList.toggle('selected', platformSelection.includes(id));
  });
}

function showPlatformSelection() {
  progress(1 / (flow.length + 3));
  box().innerHTML = '';
  const card = document.createElement('div');
  card.className = 'card fade-in';
  addCardNav(card, {back: goBack});

  const h = document.createElement('h2');
  h.className = 'q-text';
  h.textContent = '你允许我们收集哪些平台的信息来建立用户画像？';
  card.appendChild(h);

  const help = document.createElement('p');
  help.className = 'platform-help';
  help.textContent = '请选择你愿意授权的平台。之后只会尝试这些平台；如果某个平台没有登录，系统会再问你是登录还是跳过。';
  card.appendChild(help);

  const presets = document.createElement('div');
  presets.className = 'preset-row';
  PLATFORM_PRESETS.forEach(preset => {
    const btn = document.createElement('button');
    btn.className = 'preset-btn';
    btn.textContent = preset.label;
    btn.onclick = () => {
      platformSelection = Array.from(new Set(platformSelection.concat(preset.ids)));
      syncPlatformButtons();
    };
    presets.appendChild(btn);
  });
  const clear = document.createElement('button');
  clear.className = 'preset-btn';
  clear.textContent = '清空';
  clear.onclick = () => {
    platformSelection = [];
    syncPlatformButtons();
  };
  presets.appendChild(clear);
  card.appendChild(presets);

  const grid = document.createElement('div');
  grid.className = 'platform-grid';
  PLATFORMS.forEach(platform => {
    const btn = document.createElement('button');
    btn.className = 'option-btn' + (platformSelection.includes(platform.id) ? ' selected' : '');
    btn.setAttribute('data-platform-id', platform.id);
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
    grid.appendChild(btn);
  });
  card.appendChild(grid);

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
  addCardNav(card, {back: goBack, skip: skipCurrent, skipTitle: '使用默认时间范围并继续'});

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
  const constructMap = {};

  flow.forEach(qid => {
    const key = qid.toUpperCase().replace('_', '.');
    const q = Q[qid];
    constructMap[key] = {
      question_id: qid,
      question_text: q.text,
      construct: q.construct,
      basis: q.basis,
      evidence_use: q.evidence_use
    };

    const a = answers[qid];
    if (!a || (Array.isArray(a) && a.length === 0)) {
      unanswered.push(key);
    } else if (typeof a === 'string') {
      out[key] = a;
    } else if (Array.isArray(a)) {
      out[key] = a.map(item => ({id: item.id, code: item.code, label: item.label, tags: item.tags || []}));
    } else {
      out[key] = {id: a.id, code: a.code, label: a.label, tags: a.tags || []};
    }
  });

  const payload = {
    questionnaire_meta: QUESTIONNAIRE_META,
    authorized_platforms: platformSelection,
    data_range_months: dataRangeMonths,
    branch_triggers: {
      'Q1.1': false,
      'Q4.1': false
    },
    construct_map: constructMap,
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
            'source': 'cold-start-questionnaire',
            'questionnaire_version': result.get('questionnaire_meta', {}).get('version')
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
