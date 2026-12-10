import { useApp } from '../appContext.js';
import { describeOrder } from '../core/trade/orderText.js';
import { Key } from './Key.jsx';

export function OrdersPanel() {
  const { orders, auth } = useApp();
  return (
    <section aria-labelledby="orders-heading" className="panel">
      <h2 id="orders-heading">Limit orders</h2>
      <p>
        Say &quot;read my orders&quot; or &quot;cancel order 1&quot;. Earshot tells you when an
        order fills while it is open. Jupiter&apos;s minimum order is $10.
      </p>
      <button type="button" onClick={orders.hear} aria-keyshortcuts="o" disabled={!auth.session}>
        Hear my orders <Key>O</Key>
      </button>
      {orders.open.length > 0 && (
        <ol className="orders-list">
          {orders.open.map((order) => (
            <li key={order.id}>{describeOrder(order)}</li>
          ))}
        </ol>
      )}
    </section>
  );
}
