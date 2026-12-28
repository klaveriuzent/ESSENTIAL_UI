import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { alertCloseLook, alertDescriptionLook, alertRole, alertSetup, alertTypeKey, ALERT_TYPES } from '@klaveriuzent/essential-ui-core/recipes/alert.js';
import enAlert from '@klaveriuzent/essential-ui-core/locale/en_US/Alert.js';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

describe('alert recipe', () => {
  it('role: alert only for errors by default; an own role wins; empty or null gives none', () => {
    assert.equal(alertRole('error'), 'alert');
    for (const t of ['info', 'success', 'warning']) assert.equal(alertRole(t), 'status');
    assert.equal(alertRole('error', 'status'), 'status');
    assert.equal(alertRole('info', ''), undefined);
    assert.equal(alertRole('info', null), undefined);
  });

  it('shows the icon by default, banner or not; showIcon false hides it', () => {
    assert.equal(alertSetup({}).showIcon, true);
    assert.equal(alertSetup({ banner: true }).showIcon, true);
    assert.equal(alertSetup({ showIcon: false }).showIcon, false);
  });

  it('every type has a hidden prefix in English and Indonesian', () => {
    for (const t of Object.keys(ALERT_TYPES)) {
      assert.equal(alertTypeKey(t), t);
      assert.ok(enAlert[t].endsWith(':'));
      assert.ok(idID.Alert[t].endsWith(':'));
    }
    assert.equal(alertTypeKey('unknown'), 'info');
    assert.equal(idID.Alert.warning, 'Peringatan:');
  });

  it('contrast: warning icon and stripe use a dark amber; solid description and close keep full color; close is 24 px', () => {
    assert.match(ALERT_TYPES.warning.color, /text-amber-700/);
    assert.match(ALERT_TYPES.warning.strip, /amber-600/);
    const solid = alertSetup({ variant: 'solid' });
    assert.doesNotMatch(alertDescriptionLook(solid), /opacity/);
    assert.doesNotMatch(alertCloseLook(solid), /opacity/);
    assert.match(alertCloseLook(alertSetup({})), /size-6/);
  });
});
