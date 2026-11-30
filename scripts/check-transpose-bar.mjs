import assert from 'node:assert/strict';

// Tap the same screen coordinates each time, as someone using the bottom bar would.
export async function checkTransposeBar(page) {
  const group = page.getByRole('group', { name: 'Transpose', exact: true });
  const row = page.locator('.dock .chips');
  const position = page.getByRole('slider', { name: 'Position in the song' });
  const playhead = await position.inputValue();
  await group.evaluate(el => el.scrollIntoView({block: 'nearest', inline: 'center'}));
  const scrollLeft = await row.evaluate(el => el.scrollLeft);
  assert.ok(scrollLeft > 0, 'the controls must overflow at this phone width');

  const up = await group.getByRole('button', {name: 'Transpose up a semitone'}).boundingBox();
  const down = await group.getByRole('button', {name: 'Transpose down a semitone'}).boundingBox();
  const reset = group.getByRole('button', {name: /original key/});
  const center = await reset.boundingBox();
  for (const [button, value] of [[up, '+1'], [up, '+2'], [down, '+1'], [center, '0'], [down, '−1'], [center, '0']]) {
    await page.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2);
    assert.equal(await reset.textContent(), `Transpose ${value}`);
    const after = await row.evaluate(el => el.scrollLeft);
    assert.ok(Math.abs(after - scrollLeft) <= 1, `transpose scrolled the bar from ${scrollLeft} to ${after}`);
    assert.equal(await position.inputValue(), playhead);
  }
  return {scrollLeft, playhead};
}
