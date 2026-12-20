export async function travelFromMap(page, region, mapId) {
  await page.getByTestId(`map-region-${region}`).click();
  await page.getByRole('button', { name: '顯示地點清單' }).click();
  await page.getByTestId(`map-travel-${mapId}-quick`).click();
  const travel = page.getByTestId(`map-travel-${mapId}`);
  if (await travel.isVisible()) {
    await travel.click();
  } else {
    await page.locator('.travel-map-preview').getByText('目前所在地', { exact: true }).waitFor();
    await page.getByTestId('modal-close-btn').click();
  }
}
