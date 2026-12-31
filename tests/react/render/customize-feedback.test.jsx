// Customization contract for Alert, Result, Progress, Spin, Skeleton and LoadingBar: className / style /
// classNames / styles, data-slot on every part, and ConfigProvider `components` presets.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import Alert from '@/components/Alert/Alert.tsx';
import Result from '@/components/Result/Result.tsx';
import Progress from '@/components/Progress/Progress.tsx';
import Spin from '@/components/Spin/Spin.tsx';
import Skeleton from '@/components/Skeleton/Skeleton.tsx';
import LoadingBar from '@/components/LoadingBar/LoadingBar.tsx';

const part = (root, name) => root.querySelector(`[data-slot="${name}"]`);
const parts = (root, name) => root.querySelectorAll(`[data-slot="${name}"]`);

describe('Alert', () => {
  it('marks its parts and takes classNames / styles per part', () => {
    const { container } = render(
      <Alert
        id="a1"
        data-x="1"
        message="Saved"
        description="All rows were saved"
        showIcon
        closable
        action={<button type="button">Undo</button>}
        className="mb-4"
        style={{ maxWidth: 400 }}
        classNames={{ box: 'rounded-none px-2', icon: 'text-danger', message: 'text-lg', action: 'self-center' }}
        styles={{ description: { color: 'red' }, close: { opacity: 0.5 } }}
      />
    );
    const root = part(container, 'alert');
    expect(root.id).toBe('a1');
    expect(root.dataset.x).toBe('1');
    expect(root.getAttribute('role')).toBe('status');
    expect(root.className).toContain('mb-4');
    expect(root.style.maxWidth).toBe('400px');
    const box = part(container, 'alert-box');
    expect(box.className).toContain('rounded-none');
    expect(box.className).not.toContain('rounded-lg');
    expect(box.className).not.toMatch(/\bpx-5\b/);
    expect(box.style.borderLeftColor).toBeTruthy(); // accent stripe kept
    expect(part(container, 'alert-icon').className).toContain('text-danger');
    expect(part(container, 'alert-content')).toBeTruthy();
    expect(part(container, 'alert-message').className).toContain('text-lg');
    expect(part(container, 'alert-message').className).not.toContain('text-base');
    expect(part(container, 'alert-description').style.color).toBe('red');
    expect(part(container, 'alert-action').className).toContain('self-center');
    expect(part(container, 'alert-close').style.opacity).toBe('0.5');
  });

  it('closeIcon={false} hides the close button even when closable', () => {
    const { container } = render(<Alert message="x" closable closeIcon={false} />);
    expect(part(container, 'alert-close')).toBeNull();
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Alert: { variant: 'solid', type: 'success', classNames: { box: 'shadow-none' } } }}>
        <Alert message="A" />
        <Alert message="B" variant="soft" classNames={{ box: 'shadow-lg' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'alert-box');
    expect(a.className).toContain('bg-success');
    expect(a.className).toContain('shadow-none');
    expect(b.className).toContain('bg-success/10'); // soft + preset type
    expect(b.className).toContain('shadow-lg');
    expect(b.className).not.toContain('shadow-none');
  });
});

describe('Result', () => {
  it('marks its parts; className padding replaces every default padding', () => {
    const { container } = render(
      <Result
        id="r1"
        status="success"
        title="Done"
        subTitle="PO-0451 was sent"
        extra={<button type="button">Back</button>}
        className="p-0"
        classNames={{ icon: 'rounded-full', title: 'text-2xl', extra: 'justify-start' }}
        styles={{ subtitle: { color: 'red' }, image: { marginBottom: 4 } }}
      >
        details
      </Result>
    );
    const root = part(container, 'result');
    expect(root.id).toBe('r1');
    expect(root.className).toContain('p-0');
    expect(root.className).not.toMatch(/\bpy-12\b|sm:px-8/);
    expect(part(container, 'result-image').style.marginBottom).toBe('4px');
    expect(part(container, 'result-icon').className).toContain('rounded-full');
    expect(part(container, 'result-icon').className).not.toContain('rounded-2xl');
    expect(part(container, 'result-title').className).toContain('text-2xl');
    expect(part(container, 'result-title').className).not.toContain('text-xl');
    expect(part(container, 'result-subtitle').style.color).toBe('red');
    expect(part(container, 'result-extra').className).toContain('justify-start');
    expect(part(container, 'result-content').textContent).toBe('details');
  });

  it('icon replaces the badge on a 403 / 404 / 500 picture', () => {
    const { container } = render(<Result status="404" icon={<b data-own="icon">?</b>} classNames={{ code: 'text-ink/20' }} />);
    expect(part(container, 'result-code').textContent).toBe('404');
    expect(part(container, 'result-code').className).toContain('text-ink/20');
    expect(part(container, 'result-icon').querySelector('[data-own="icon"]')).toBeTruthy();
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Result: { status: 'error', classNames: { title: 'text-danger' } } }}>
        <Result title="A" />
        <Result title="B" status="success" classNames={{ title: 'text-success' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'result');
    expect(part(a, 'result-icon').className).toContain('bg-danger/10');
    expect(part(a, 'result-title').className).toContain('text-danger');
    expect(part(b, 'result-icon').className).toContain('bg-success/10');
    expect(part(b, 'result-title').className).toContain('text-success');
    expect(part(b, 'result-title').className).not.toContain('text-danger');
  });
});

describe('Progress', () => {
  it('line: marks rail, track, success and text; rest reaches the root', () => {
    const { container } = render(
      <Progress
        percent={40}
        success={{ percent: 10 }}
        aria-label="Budget used"
        id="p1"
        className="gap-4"
        classNames={{ rail: 'rounded-none', track: 'rounded-none', text: 'text-danger' }}
        styles={{ track: { opacity: 0.8 }, success: { opacity: 0.5 } }}
      />
    );
    const root = part(container, 'progress');
    expect(root.id).toBe('p1');
    expect(root.getAttribute('aria-label')).toBe('Budget used');
    expect(root.getAttribute('role')).toBe('progressbar');
    expect(root.className).toContain('gap-4');
    expect(root.className).not.toContain('gap-2');
    const rail = part(container, 'progress-rail');
    expect(rail.className).toContain('rounded-none');
    expect(rail.className).not.toContain('rounded-full');
    const track = part(container, 'progress-track');
    expect(track.style.width).toBe('40%');
    expect(track.style.opacity).toBe('0.8');
    expect(part(container, 'progress-success').style.opacity).toBe('0.5');
    expect(part(container, 'progress-text').className).toContain('text-danger');
  });

  it('steps mark each block; strokeWidth sets the bar height', () => {
    const { container } = render(<Progress percent={50} steps={4} strokeWidth={14} classNames={{ step: 'rounded-sm' }} />);
    const steps = parts(container, 'progress-step');
    expect(steps).toHaveLength(4);
    expect(steps[0].className).toContain('rounded-sm');
    expect(steps[0].style.height).toBe('14px');
    expect(steps[1].dataset.active).toBe('true');
    expect(steps[2].dataset.active).toBeUndefined();
  });

  it('circle: rail / track / text parts and strokeWidth in px', () => {
    const { container } = render(<Progress type="circle" percent={30} size={100} strokeWidth={10} styles={{ text: { color: 'red' } }} />);
    const rail = part(container, 'progress-rail');
    expect(rail.tagName.toLowerCase()).toBe('circle');
    expect(rail.getAttribute('stroke-width')).toBe('10');
    expect(part(container, 'progress-track').tagName.toLowerCase()).toBe('circle');
    expect(part(container, 'progress-text').style.color).toBe('red');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Progress: { size: 'small', showInfo: false, classNames: { rail: 'bg-page' } } }}>
        <Progress percent={20} />
        <Progress percent={20} showInfo classNames={{ rail: 'bg-surface' }} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'progress');
    expect(a.className).toContain('text-xs');
    expect(part(a, 'progress-text')).toBeNull();
    expect(part(a, 'progress-rail').className).toContain('bg-page');
    expect(part(b, 'progress-text')).toBeTruthy();
    expect(part(b, 'progress-rail').className).toContain('bg-surface');
    expect(part(b, 'progress-rail').className).not.toContain('bg-page');
  });
});

describe('Spin', () => {
  it('standalone: indicator and tip parts; className display replaces inline-flex', () => {
    const { container } = render(<Spin tip="Loading rows" id="s1" className="flex" classNames={{ indicator: 'text-danger', tip: 'text-xs' }} />);
    const root = part(container, 'spin');
    expect(root.id).toBe('s1');
    expect(root.className).toContain('flex');
    expect(root.className).not.toContain('inline-flex');
    expect(part(container, 'spin-indicator').getAttribute('class')).toContain('text-danger');
    expect(part(container, 'spin-tip').className).toContain('text-xs');
    expect(part(container, 'spin-tip').className).not.toContain('text-sm');
  });

  it('nested: mask and container parts; custom indicator is marked too', () => {
    const { container } = render(
      <Spin indicator={<i>o</i>} classNames={{ mask: 'max-h-none', container: 'opacity-20' }} styles={{ indicator: { color: 'red' } }}>
        <p>content</p>
      </Spin>
    );
    expect(part(container, 'spin').getAttribute('aria-busy')).toBe('true');
    expect(part(container, 'spin-mask').className).toContain('max-h-none');
    expect(part(container, 'spin-mask').className).not.toContain('max-h-[400px]');
    expect(part(container, 'spin-container').className).toContain('opacity-20');
    expect(part(container, 'spin-container').className).not.toContain('opacity-40');
    expect(part(container, 'spin-indicator').style.color).toBe('red');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ Spin: { size: 'large', tip: 'Wait', classNames: { tip: 'italic' } } }}>
        <Spin />
        <Spin size="small" tip="Own" />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'spin');
    expect(part(a, 'spin-indicator').getAttribute('class')).toContain('size-10');
    expect(part(a, 'spin-tip').textContent).toBe('Wait');
    expect(part(a, 'spin-tip').className).toContain('italic');
    expect(part(b, 'spin-indicator').getAttribute('class')).toContain('size-4');
    expect(part(b, 'spin-tip').textContent).toBe('Own');
  });
});

describe('Skeleton', () => {
  it('marks avatar, content, title, paragraph and every line', () => {
    const { container } = render(
      <Skeleton
        avatar
        paragraph={{ rows: 3 }}
        id="k1"
        className="gap-2"
        classNames={{ avatar: 'rounded-md', title: 'h-6', line: 'h-2', paragraph: 'space-y-2' }}
        styles={{ title: { width: '80%' }, line: { opacity: 0.5 } }}
      />
    );
    const root = part(container, 'skeleton');
    expect(root.id).toBe('k1');
    expect(root.className).toContain('gap-2');
    expect(root.className).not.toContain('gap-4');
    const avatar = part(container, 'skeleton-avatar');
    expect(avatar.className).toContain('rounded-md');
    expect(avatar.className).not.toContain('rounded-full');
    expect(part(container, 'skeleton-content')).toBeTruthy();
    const title = part(container, 'skeleton-title');
    expect(title.className).toContain('h-6');
    expect(title.className).not.toContain('h-4');
    expect(title.style.width).toBe('80%');
    expect(part(container, 'skeleton-paragraph').className).toContain('space-y-2');
    const lines = parts(container, 'skeleton-line');
    expect(lines).toHaveLength(3);
    expect(lines[0].className).toContain('h-2');
    expect(lines[2].style.width).toBe('61%');
    expect(lines[2].style.opacity).toBe('0.5');
  });

  it('shapes take className / style / rest and their own presets', () => {
    const { container } = render(
      <ConfigProvider components={{ 'Skeleton.Button': { size: 'large', className: 'rounded-none' }, Skeleton: { active: true } }}>
        <Skeleton.Button id="b1" />
        <Skeleton.Button size="small" />
        <Skeleton.Input style={{ width: 50 }} />
        <Skeleton.Image classNames={{ icon: 'size-4' }} />
        <Skeleton.Node className="size-10">n</Skeleton.Node>
        <Skeleton paragraph={false} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'skeleton-button');
    expect(a.id).toBe('b1');
    expect(a.className).toContain('rounded-none');
    expect(a.className).not.toContain('rounded-md');
    expect(a.style.height).toBe('40px');
    expect(b.style.height).toBe('24px'); // own size wins
    expect(part(container, 'skeleton-input').style.width).toBe('50px');
    expect(part(container, 'skeleton-image-icon').getAttribute('class')).toContain('size-4');
    expect(part(container, 'skeleton-node').className).toContain('size-10');
    expect(part(container, 'skeleton-node').className).not.toContain('size-24');
    expect(part(container, 'skeleton-title').className).toContain('skeleton-active');
  });
});

describe('LoadingBar', () => {
  it('with percent: a determinate progressbar that follows the real value', () => {
    const { container } = render(<LoadingBar loading delay={0} percent={40} />);
    const root = part(container, 'loading-bar');
    expect(root.getAttribute('aria-valuemin')).toBe('0');
    expect(root.getAttribute('aria-valuemax')).toBe('100');
    // told in steps of 10, so screen readers do not talk without a pause
    expect(Number(root.getAttribute('aria-valuenow')) % 10).toBe(0);
    expect(root.hasAttribute('aria-busy')).toBe(false);
    expect(part(container, 'loading-bar-bar').style.transition).toBe('none'); // frames move it, not a transition
  });

  it('without percent: no aria-valuenow (indeterminate)', () => {
    const { container } = render(<LoadingBar loading delay={0} />);
    expect(part(container, 'loading-bar').hasAttribute('aria-valuenow')).toBe(false);
  });

  it('marks bar and glow; className / style / rest reach the root', () => {
    const { container } = render(
      <LoadingBar loading delay={0} id="l1" className="z-10" style={{ top: 56 }} classNames={{ bar: 'rounded-full' }} styles={{ glow: { display: 'none' } }} />
    );
    const root = part(container, 'loading-bar');
    expect(root.id).toBe('l1');
    expect(root.className).toContain('z-10');
    expect(root.className).not.toContain('z-[1100]');
    expect(root.style.top).toBe('56px');
    expect(root.style.height).toBe('3px');
    expect(part(container, 'loading-bar-bar').className).toContain('rounded-full');
    expect(part(container, 'loading-bar-glow').style.display).toBe('none');
  });

  it('takes defaults from ConfigProvider components; own props still win', () => {
    const { container } = render(
      <ConfigProvider components={{ LoadingBar: { height: 5, fixed: false, delay: 0 } }}>
        <LoadingBar loading />
        <LoadingBar loading height={2} />
      </ConfigProvider>
    );
    const [a, b] = parts(container, 'loading-bar');
    expect(a.style.height).toBe('5px');
    expect(a.className).toContain('absolute');
    expect(b.style.height).toBe('2px');
  });
});
