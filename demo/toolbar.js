const reports = {
  standard: [
    'Ready · 7 fictional assignments + 2 events · 1 duplicate source merged · local saves enabled',
    '已就绪 · 7 项虚构作业和 2 场活动，已合并 1 条重复记录 · 可在本机保存'
  ],
  capacity: [
    'Ready · 3 fictional assignments · constrained capacity · local saves enabled',
    '已就绪 · 3 项虚构作业 · 时间不足 · 可在本机保存'
  ],
  fail: [
    'Next save will fail once. Your previous saved data will remain. Retry the same action.',
    '下一次保存会失败一次。已保存的数据会保留，重试即可。'
  ],
  deadline: [
    'Systems lab is now due Nov 5 at 12:00. Review the changed task data, update the plan, and generate again.',
    'Systems lab 改到 11 月 5 日 12:00 截止。请核对任务变化，更新计划中的任务，再重新生成。'
  ],
  reset: ['Restoring fictional sample data…', '正在恢复演示数据…'],
  loading: ['Loading fictional tasks…', '正在加载虚构任务…'],
  language: ['Could not save the language. Try again.', '无法保存语言设置，请重试。']
};

export function createToolbar(frame, hourField) {
  const status = document.querySelector('#demo-status');
  const toggle = document.querySelector('#demo-language');
  const clock = document.querySelector('.demo-clock');
  const labels = [...document.querySelectorAll('[data-label-zh]')].map((node) => [
    node,
    node.getAttribute('aria-label')
  ]);
  const text = [...document.querySelectorAll('[data-zh]')].map((node) => [node, node.textContent]);
  let language = 'en';
  let message = 'loading';

  function report(value) {
    message = value;
    status.textContent = Object.hasOwn(reports, value) ? reports[value][language === 'zh-CN' ? 1 : 0] : value;
    status.classList.toggle('ready', value === 'standard' || value === 'capacity');
  }

  function showHour(hour) {
    hourField.value = String(hour);
    const time = hourField.selectedOptions[0].textContent;
    clock.textContent =
      language === 'zh-CN' ? `芝加哥时间 2026 年 11 月 5 日 ${time}` : `Nov 5, 2026 at ${time} in Chicago`;
  }

  function showLanguage(value) {
    language = value;
    const zh = language === 'zh-CN';
    document.documentElement.lang = language;
    document.title = zh ? 'Canvas 规划日历 | 离线演示' : 'Canvas Planning Calendar | Local demo';
    frame.title = zh ? '使用虚构数据的 Canvas 规划日历' : 'Canvas planner with fictional sample data';
    for (const [node, en] of text) node.textContent = zh ? node.dataset.zh : en;
    for (const [node, en] of labels) node.setAttribute('aria-label', zh ? node.dataset.labelZh : en);
    toggle.lang = zh ? 'en' : 'zh-CN';
    toggle.textContent = zh ? 'English' : '中文';
    toggle.disabled = false;
    showHour(hourField.value);
    report(message);
  }

  return {report, showLanguage, showHour, toggle};
}
