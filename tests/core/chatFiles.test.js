import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { anyStreaming, chatFileProblem } from '@klaveriuzent/essential-ui-core/Chat/chatUtils.js';
import { chatBubbleClass, chatStatusClass, CHAT_PARTS } from '@klaveriuzent/essential-ui-core/recipes/chat.js';

describe('chatFileProblem', () => {
  it('flags files over maxSize or outside accept', () => {
    assert.equal(chatFileProblem({ name: 'a.pdf', type: 'application/pdf', size: 10 }), null);
    assert.equal(chatFileProblem({ name: 'a.pdf', size: 2048 }, { maxSize: 1024 }), 'size');
    assert.equal(chatFileProblem({ name: 'a.pdf', size: 1024 }, { maxSize: 1024 }), null);
    assert.equal(chatFileProblem({ name: 'a.exe', type: '' }, { accept: '.pdf,image/*' }), 'type');
    assert.equal(chatFileProblem({ name: 'p.png', type: 'image/png', size: 5 }, { accept: '.pdf,image/*', maxSize: 10 }), null);
  });
});

describe('anyStreaming', () => {
  it('is true while a message streams', () => {
    assert.equal(anyStreaming([{ key: 1 }, { key: 2, streaming: true }]), true);
    assert.equal(anyStreaming([{ key: 1 }]), false);
    assert.equal(anyStreaming(undefined), false);
  });
});

describe('chat recipe', () => {
  it('keeps a failed bubble fully opaque with a danger outline', () => {
    const cls = chatBubbleClass({ mine: true, last: true, failed: true });
    assert.ok(!cls.includes('opacity-'));
    assert.ok(cls.includes('ring-danger'));
  });
  it('shows the Reply action without hover and gives it a touch-size target', () => {
    assert.ok(!CHAT_PARTS.actions.includes('opacity-0'));
    assert.ok(CHAT_PARTS.actions.includes('pointer-coarse:size-11'));
  });
  it('draws delivery ticks in full white', () => {
    assert.equal(chatStatusClass(true), chatStatusClass(false));
    assert.ok(!chatStatusClass(false).includes('/75'));
  });
});
