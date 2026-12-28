// Cascader: lazy load errors / empty children, live announcements, narrow screens, keyboard and the clear button.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import Cascader from '@/components/Cascader/Cascader.tsx';

const TREE = [
  {
    value: 'alfa',
    label: 'PT Alfa',
    children: [
      { value: 'mdn', label: 'Plant Medan', children: [{ value: 'g1', label: 'Gudang 1' }, { value: 'g2', label: 'Gudang 2' }] },
      { value: 'jkt', label: 'Plant Jakarta' },
    ],
  },
  { value: 'beta', label: 'CV Beta' },
  { value: 'bumi', label: 'CV Bumi' },
];

const status = () => screen.getByRole('status');

function Lazy({ loader }) {
  const [options, setOptions] = useState([{ value: 'su', label: 'Sumatera', isLeaf: false }]);
  return <Cascader aria-label="Area" options={options} loadData={(sel) => loader(sel, setOptions)} />;
}

describe('Cascader lazy loading', () => {
  it('shows "Could not load" with Try again when loadData rejects, then loads on retry', async () => {
    const user = userEvent.setup();
    let calls = 0;
    const loader = (sel, setOptions) => {
      calls += 1;
      if (calls === 1) return Promise.reject(new Error('net'));
      setOptions((prev) => prev.map((o) => ({ ...o, children: [{ value: 'mdn', label: 'Medan' }] })));
      return Promise.resolve();
    };
    render(<Lazy loader={loader} />);
    await user.click(screen.getByRole('combobox', { name: 'Area' }));
    await user.click(screen.getByRole('option', { name: /Sumatera/ }));
    // shown in the popup and announced in the live region: the same text twice
    await waitFor(() => expect(document.querySelector('[data-slot="cascader-status"]')).toHaveTextContent('Could not load Sumatera.'));
    await waitFor(() => expect(status()).toHaveTextContent('Could not load Sumatera.'));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('option', { name: 'Medan' })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="cascader-status"]')).toBeNull();
    expect(calls).toBe(2);
  });

  it('announces loading and shows "No items" when the load resolves without children', async () => {
    const user = userEvent.setup();
    let resolve;
    render(<Lazy loader={() => new Promise((r) => (resolve = r))} />);
    await user.click(screen.getByRole('combobox', { name: 'Area' }));
    await user.click(screen.getByRole('option', { name: /Sumatera/ }));
    await waitFor(() => expect(status()).toHaveTextContent('Loading Sumatera…'));
    expect(screen.getByRole('listbox', { name: 'Level 1' })).toHaveAttribute('aria-busy', 'true');
    await act(async () => resolve());
    expect(await screen.findByText('No items')).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'Level 1' })).not.toHaveAttribute('aria-busy');
  });

  it('stops the spinner when a void loadData sets an empty children list', async () => {
    const user = userEvent.setup();
    render(<Lazy loader={(sel, setOptions) => void setTimeout(() => setOptions((p) => p.map((o) => ({ ...o, children: [] }))), 10)} />);
    await user.click(screen.getByRole('combobox', { name: 'Area' }));
    await user.click(screen.getByRole('option', { name: /Sumatera/ }));
    expect(await screen.findByText('No items')).toBeInTheDocument();
  });

  it('turns a throwing loadData into the error message', async () => {
    const user = userEvent.setup();
    render(
      <Lazy
        loader={() => {
          throw new Error('x');
        }}
      />
    );
    await user.click(screen.getByRole('combobox', { name: 'Area' }));
    await user.click(screen.getByRole('option', { name: /Sumatera/ }));
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('does not update state after unmount when the load settles late', async () => {
    const user = userEvent.setup();
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    let reject;
    const { unmount } = render(<Lazy loader={() => new Promise((_, r) => (reject = r))} />);
    await user.click(screen.getByRole('combobox', { name: 'Area' }));
    await user.click(screen.getByRole('option', { name: /Sumatera/ }));
    unmount();
    await act(async () => reject(new Error('late')));
    expect(err).not.toHaveBeenCalled();
    err.mockRestore();
  });
});

describe('Cascader announcements and names', () => {
  it('describes the search input with the chosen path and announces a keyboard pick', async () => {
    const user = userEvent.setup();
    render(<Cascader aria-label="Lokasi" options={TREE} defaultValue={['alfa', 'mdn', 'g1']} showSearch />);
    const input = screen.getByRole('combobox', { name: 'Lokasi' });
    expect(input).toHaveAccessibleDescription('PT Alfa / Plant Medan / Gudang 1');
    await user.type(input, 'jakarta');
    await waitFor(() => expect(status()).toHaveTextContent('1 result'));
    await user.keyboard('{Enter}');
    await waitFor(() => expect(status()).toHaveTextContent('Selected: PT Alfa / Plant Jakarta'));
  });

  it('names columns with levelNames and marks options that have a level below', async () => {
    const user = userEvent.setup();
    render(<Cascader aria-label="Lokasi" options={TREE} defaultValue={['alfa', 'mdn']} levelNames={['Perusahaan', 'Plant', 'Gudang']} />);
    await user.click(screen.getByRole('combobox', { name: 'Lokasi' }));
    expect(screen.getByRole('listbox', { name: 'Perusahaan' })).toBeInTheDocument();
    expect(screen.getByRole('listbox', { name: 'Plant' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /^PT Alfa\W*has sub-items$/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'CV Beta' })).toBeInTheDocument();
  });

  it('search: no empty item inside a listbox, aria-selected marks the current value, rows carry a title', async () => {
    const user = userEvent.setup();
    render(<Cascader aria-label="Lokasi" options={TREE} defaultValue={['alfa', 'jkt']} showSearch />);
    const input = screen.getByRole('combobox', { name: 'Lokasi' });
    await user.type(input, 'plant');
    const opts = screen.getAllByRole('option');
    const jkt = opts.find((o) => o.textContent === 'PT Alfa / Plant Jakarta');
    expect(jkt).toHaveAttribute('aria-selected', 'true');
    expect(jkt).toHaveAttribute('title', 'PT Alfa / Plant Jakarta');
    expect(opts.filter((o) => o.getAttribute('aria-selected') === 'true')).toHaveLength(1);
    await user.clear(input);
    await user.type(input, 'zzz');
    expect(screen.queryByRole('listbox')).toBeNull();
    await waitFor(() => expect(status()).toHaveTextContent('No matches'));
  });
});

describe('Cascader keyboard', () => {
  it('Home / End and type-ahead move within the column', async () => {
    const user = userEvent.setup();
    render(<Cascader aria-label="Lokasi" options={TREE} />);
    const box = screen.getByRole('combobox', { name: 'Lokasi' });
    box.focus();
    await user.keyboard('{ArrowDown}');
    const active = () => document.getElementById(box.getAttribute('aria-activedescendant'))?.textContent;
    await user.keyboard('{End}');
    expect(active()).toBe('CV Bumi');
    await user.keyboard('{Home}');
    expect(active()).toMatch(/^PT Alfa/);
    await user.keyboard('c');
    expect(active()).toBe('CV Beta');
    await user.keyboard('c');
    expect(active()).toBe('CV Bumi');
  });
});

describe('Cascader clear button', () => {
  it('clears and puts focus back on the field without opening the list', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Cascader aria-label="Lokasi" options={TREE} defaultValue={['beta']} allowClear showSearch onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenCalledWith([], []);
    const input = screen.getByRole('combobox', { name: 'Lokasi' });
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('has a 24 px target', () => {
    render(<Cascader aria-label="Lokasi" options={TREE} defaultValue={['beta']} allowClear />);
    expect(screen.getByRole('button', { name: 'Clear' }).className).toContain('size-6');
  });
});

describe('Cascader on a narrow screen', () => {
  it('shows one column at a time with a Back button; Esc steps back first', async () => {
    const user = userEvent.setup();
    const width = window.innerWidth;
    window.innerWidth = 375;
    try {
      render(<Cascader aria-label="Lokasi" options={TREE} levelNames={['Perusahaan', 'Plant', 'Gudang']} />);
      const box = screen.getByRole('combobox', { name: 'Lokasi' });
      await user.click(box);
      expect(screen.getAllByRole('listbox')).toHaveLength(1);
      await user.click(screen.getByRole('option', { name: /PT Alfa/ }));
      expect(screen.getByRole('listbox', { name: 'Plant' })).toBeInTheDocument();
      expect(screen.queryByRole('listbox', { name: 'Perusahaan' })).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Back to Perusahaan' }));
      expect(screen.getByRole('listbox', { name: 'Perusahaan' })).toBeInTheDocument();
      await user.click(screen.getByRole('option', { name: /PT Alfa/ }));
      box.focus();
      fireEvent.keyDown(box, { key: 'Escape' });
      expect(screen.getByRole('listbox', { name: 'Perusahaan' })).toBeInTheDocument();
      expect(box).toHaveAttribute('aria-expanded', 'true');
      fireEvent.keyDown(box, { key: 'Escape' });
      expect(box).toHaveAttribute('aria-expanded', 'false');
    } finally {
      window.innerWidth = width;
    }
  });

  it('lets columns scroll sideways inside the popup on wider screens', async () => {
    const user = userEvent.setup();
    render(<Cascader aria-label="Lokasi" options={TREE} defaultValue={['alfa', 'mdn', 'g1']} />);
    await user.click(screen.getByRole('combobox', { name: 'Lokasi' }));
    expect(document.querySelector('[data-slot="cascader-popup"]').className).toContain('overflow-x-auto');
    expect(screen.getAllByRole('listbox')).toHaveLength(3);
  });
});

describe('Cascader hover expand', () => {
  it('waits a moment before opening the next column on hover', async () => {
    render(<Cascader aria-label="Lokasi" options={TREE} expandTrigger="hover" />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Lokasi' }));
    const alfa = screen.getByRole('option', { name: /PT Alfa/ });
    fireEvent.mouseEnter(alfa);
    expect(screen.getAllByRole('listbox')).toHaveLength(1);
    fireEvent.mouseLeave(alfa);
    await new Promise((r) => setTimeout(r, 250));
    expect(screen.getAllByRole('listbox')).toHaveLength(1);
    fireEvent.mouseEnter(alfa);
    await waitFor(() => expect(screen.getAllByRole('listbox')).toHaveLength(2));
  });
});
