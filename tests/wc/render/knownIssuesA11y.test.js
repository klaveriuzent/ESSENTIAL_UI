// The accessibility fixes the elements share with the React components.
import { afterEach, describe, expect, it } from 'vitest';
import '@klaveriuzent/essential-ui-wc/chat.js';
import '@klaveriuzent/essential-ui-wc/conversations.js';
import '@klaveriuzent/essential-ui-wc/popconfirm.js';
import '@klaveriuzent/essential-ui-wc/ribbon.js';
import '@klaveriuzent/essential-ui-wc/tooltip.js';

async function mount(html, props = {}) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  document.body.append(wrap);
  const el = wrap.firstElementChild;
  Object.assign(el, props);
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
  return el;
}

afterEach(() => document.body.replaceChildren());

describe('accessibility fixes shared with React', () => {
  it('<eui-ribbon> shows its full text on hover', async () => {
    const el = await mount('<eui-ribbon text="Menunggu persetujuan direksi"><div>x</div></eui-ribbon>');
    expect(el.querySelector('[data-slot="ribbon-text"]').title).toBe('Menunggu persetujuan direksi');
  });

  it('<eui-chat>: the log always has a name and a message is an article', async () => {
    const el = await mount('<eui-chat></eui-chat>', { messages: [{ key: 1, author: 'Budi', content: 'Halo' }] });
    expect(el.querySelector('[role="log"]').getAttribute('aria-label')).toBe('Messages');
    expect(el.querySelector('[role="article"]').getAttribute('aria-label')).toBe('Budi');
  });

  it('<eui-conversations>: landmark, machine-readable time, reason of a disabled row', async () => {
    const el = await mount('<eui-conversations></eui-conversations>', {
      items: [{ key: 1, title: 'Gudang', time: '2026-01-05T08:00:00', disabled: true, disabledReason: 'Sudah diarsipkan', description: 'x' }],
    });
    expect(el.querySelector('[role="navigation"]').getAttribute('aria-label')).toBe('Conversations');
    expect(el.querySelector('time').getAttribute('datetime')).toBe(new Date('2026-01-05T08:00:00').toISOString());
    expect(el.textContent).toContain('Sudah diarsipkan');
  });

  it('<eui-tooltip> repeating the name of its button does not describe it', async () => {
    const same = await mount('<eui-tooltip title="Hapus" open><button aria-label="Hapus">x</button></eui-tooltip>');
    const other = await mount('<eui-tooltip title="Tidak bisa dibatalkan" open><button aria-label="Kirim">x</button></eui-tooltip>');
    expect(same.querySelector('button').hasAttribute('aria-describedby')).toBe(false);
    expect(other.querySelector('button').hasAttribute('aria-describedby')).toBe(true);
  });

  it('<eui-popconfirm>: a danger question has another icon shape', async () => {
    const shape = async (props) => {
      await mount('<eui-popconfirm title="Hapus?" open><button>x</button></eui-popconfirm>', props);
      const html = document.querySelector('[data-slot="popconfirm-icon"] svg').innerHTML;
      document.body.replaceChildren();
      return html;
    };
    expect(await shape({ okButtonProps: { danger: true } })).not.toBe(await shape({}));
  });
});
