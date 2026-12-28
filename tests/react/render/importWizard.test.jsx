// ImportWizard flow: focus on step headings, fixes kept across Back / Next, the mapping question,
// the problem list, file checks and messages, the result's next steps.
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ConfigProvider from '@/components/ConfigProvider/ConfigProvider.tsx';
import ImportWizard from '@/components/ImportWizard/ImportWizard.tsx';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const fields = [
  { key: 'code', title: 'Code', required: true },
  { key: 'qty', title: 'Qty', type: 'number' },
  { key: 'note', title: 'Note' },
];
const CSV = 'Code,Qty,Note\nA,1,one\nB,x,two\nC,3,three\n';

const csvFile = (text = CSV, name = 'items.csv', type = 'text/csv') => {
  const f = new File([text], name, { type });
  // older jsdom has no Blob.arrayBuffer
  if (typeof f.arrayBuffer !== 'function') f.arrayBuffer = async () => new TextEncoder().encode(text).buffer;
  return f;
};
const pick = (container, file) => fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });
const heading = () => document.activeElement;

async function toMapping(ui = <ImportWizard fields={fields} />) {
  const utils = render(ui);
  pick(utils.container, csvFile());
  await screen.findByRole('heading', { name: /Step 2 of 4, Map columns/ });
  return utils;
}

/** Fix the Qty cell of the first problem through the problem list (jumps to the cell) and the keyboard. */
function fixFirstProblem(container, value) {
  fireEvent.click(screen.getByRole('button', { name: /Row 3, Qty/ }));
  const grid = container.querySelector('[role="grid"]');
  fireEvent.keyDown(grid, { key: 'Enter' });
  const input = grid.querySelector('input');
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key: 'Enter' });
}

describe('ImportWizard steps', () => {
  it('moves the focus to the heading of each new step, not on the first render', async () => {
    const { container } = render(<ImportWizard fields={fields} />);
    expect(document.activeElement).toBe(document.body);
    pick(container, csvFile());
    const h2 = await screen.findByRole('heading', { name: 'Step 2 of 4, Map columns' });
    await waitFor(() => expect(heading()).toBe(h2)); // focus follows the step change in an effect
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(heading()).toBe(screen.getByRole('heading', { name: 'Step 3 of 4, Review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(heading()).toBe(screen.getByRole('heading', { name: 'Step 2 of 4, Map columns' }));
  });

  it('keeps fixed cells after Back and Next while the mapping stays', async () => {
    const { container } = await toMapping();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText(/1 problem to fix/)).toBeTruthy();
    fixFirstProblem(container, '7');
    expect(screen.queryByText(/problem to fix/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText(/problem to fix/)).toBeNull();
    expect(container.querySelector('[role="grid"]').textContent).toContain('7');
  });

  it('asks before rebuilding when the mapping changed after a fix; Escape keeps the fixes', async () => {
    const { container } = await toMapping();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fixFirstProblem(container, '7');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    // map Note to nothing: Qty keeps its column, so its fix survives
    const noteSelect = screen.getByLabelText('Column in the file: Note');
    fireEvent.mouseDown(noteSelect);
    fireEvent.click(noteSelect);
    const notImported = await screen.findAllByText('— not imported —');
    fireEvent.click(notImported[notImported.length - 1]);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('The column mapping changed');
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Keep my fixes'));
    fireEvent.keyDown(document, { key: 'Escape' });
    await screen.findByRole('heading', { name: 'Step 3 of 4, Review' });
    expect(screen.queryByText(/problem to fix/)).toBeNull();
  });

  it('names the unmapped required fields and marks them for screen readers', async () => {
    const csv = 'Other,Qty\nA,1\nB,2\n';
    const { container } = render(<ImportWizard fields={fields} />);
    pick(container, csvFile(csv));
    await screen.findByRole('heading', { name: /Map columns/ });
    expect(screen.getByText('1 required field is not mapped yet: Code')).toBeTruthy();
    expect(screen.getByText('(Required)').className).toContain('sr-only');
    expect(screen.getByText('* marks a required field')).toBeTruthy();
  });

  it('shows the summary with Change buttons and passes the result to resultExtra', async () => {
    const onImport = vi.fn();
    await toMapping(<ImportWizard fields={fields} onImport={onImport} resultExtra={(r) => <button type="button">View {r.imported}</button>} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('button', { name: 'Change Column mapping' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download rows with problems/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Change Rows' }));
    expect(heading()).toBe(screen.getByRole('heading', { name: 'Step 3 of 4, Review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Import 2 rows' })));
    expect(onImport).toHaveBeenCalledTimes(1);
    expect(heading()).toBe(screen.getByRole('heading', { name: '2 rows imported' }));
    expect(screen.getByRole('button', { name: 'View 2' })).toBeTruthy();
  });

  it('keeps the rows and says so when the import fails', async () => {
    await toMapping(<ImportWizard fields={fields} onImport={() => Promise.reject(new Error('Server busy.'))} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Import 2 rows' })));
    expect(screen.getByRole('alert').textContent).toBe('The import failed: Server busy. Your rows are still here and nothing was lost. Fix the cause, then try again.');
    expect(screen.getByRole('button', { name: 'Import 2 rows' })).toBeTruthy();
  });

  it('asks before "Choose another file" discards a changed mapping', async () => {
    await toMapping();
    const noteSelect = screen.getByLabelText('Column in the file: Note');
    fireEvent.mouseDown(noteSelect);
    fireEvent.click(noteSelect);
    const notImported = await screen.findAllByText('— not imported —');
    fireEvent.click(notImported[notImported.length - 1]);
    fireEvent.click(screen.getByRole('button', { name: 'Choose another file' }));
    expect((await screen.findByRole('dialog')).textContent).toContain('Discard your work on this file?');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('heading', { name: /Map columns/ })).toBeTruthy();
  });
});

describe('ImportWizard files', () => {
  it('refuses a dropped file that does not fit accept', async () => {
    const { container } = render(<ImportWizard fields={fields} />);
    const zone = container.querySelector('[data-slot="import-wizard-dropzone"]');
    fireEvent.drop(zone, { dataTransfer: { files: [csvFile('x', 'photo.png', 'image/png')] } });
    expect(screen.getByRole('alert').textContent).toContain('This type of file is not accepted. Use a file of type .xlsx,.csv.');
  });

  it('tells why a file was refused: too many rows', async () => {
    const { container } = render(<ImportWizard fields={fields} maxRows={2} />);
    pick(container, csvFile());
    expect((await screen.findByRole('alert')).textContent).toContain('This file has more than 2 rows');
  });

  it('tells that a locked workbook must be unlocked', async () => {
    const { container } = render(<ImportWizard fields={fields} />);
    const bytes = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    const f = new File([bytes], 'locked.xlsx');
    if (typeof f.arrayBuffer !== 'function') f.arrayBuffer = async () => bytes.buffer;
    pick(container, f);
    expect((await screen.findByRole('alert')).textContent).toContain('locked with a password');
  });

  it('labels the reading status and numbers in the app locale', async () => {
    const { container } = render(
      <ConfigProvider locale={idID}>
        <ImportWizard fields={fields} />
      </ConfigProvider>
    );
    expect(container.querySelector('[role="status"].sr-only')).toBeTruthy();
    pick(container, csvFile());
    await screen.findByRole('heading', { name: 'Langkah 2 dari 4, Cocokkan kolom' });
    expect(screen.getByText('Kolom tujuan')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Berikutnya' }));
    // the grid's status and the problem list use the file row (3), not the position in the grid (2)
    expect(screen.getByRole('button', { name: 'Baris 3, Qty: Isi dengan angka' })).toBeTruthy();
  });
});
