import { createLoader } from './helpers/load-module.mjs';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import test from 'node:test';
import axios from 'axios';

test('角色授权取消旧请求不产生未捕获异常，且只显示当前角色的数据', async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
  const globals = new Map();
  for (const [key, value] of Object.entries({
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  })) {
    globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  const pending = [];
  const Component = createLoader({
    '@/servers/system/role': {
      getRolePermission: (params) =>
        new Promise((resolve, reject) => {
          pending.push({ params, resolve, reject });
        }),
    },
    antd: {
      Spin: ({ spinning, children }) =>
        React.createElement('div', { 'data-loading': spinning }, children),
    },
    './MenuAuthorize': ({ treeData }) => React.createElement('pre', null, JSON.stringify(treeData)),
  })('src/pages/system/role/components/AuthorizeSelect.tsx').default;
  const root = createRoot(document.getElementById('root'));
  try {
    await act(async () =>
      root.render(
        React.createElement(React.StrictMode, null, React.createElement(Component, { id: '1' })),
      ),
    );
    assert.equal(pending.length, 1);
    await act(async () =>
      root.render(
        React.createElement(React.StrictMode, null, React.createElement(Component, { id: '2' })),
      ),
    );
    assert.equal(pending[1].params.roleId, '2');
    await act(async () => pending[0].reject(new axios.CanceledError('cancelled')));
    assert.equal(document.querySelector('[data-loading]').dataset.loading, 'true');
    await act(async () => pending[1].resolve({ code: 200, data: { treeData: [{ key: 'new' }] } }));
    assert.match(document.querySelector('pre').textContent, /new/);
    assert.equal(document.querySelector('[data-loading]').dataset.loading, 'false');

    await act(async () => root.render(React.createElement(Component, { id: '3' })));
    await act(async () => pending[2].reject(new Error('network failed')));
    assert.equal(document.querySelector('pre').textContent, '[]');
    assert.equal(document.querySelector('[data-loading]').dataset.loading, 'false');
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    for (const [key, value] of globals) {
      if (value) Object.defineProperty(globalThis, key, value);
      else delete globalThis[key];
    }
  }
});
