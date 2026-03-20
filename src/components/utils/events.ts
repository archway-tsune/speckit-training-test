/**
 * UI イベントユーティリティ
 */

/**
 * カート更新イベントを発火する。BuyerLayout のカートアイコン数を更新するために使用。カート操作（追加・削除・数量変更）後に呼ぶ
 */
export function emitCartUpdated(): void {
  window.dispatchEvent(new CustomEvent('cart-updated'));
}
