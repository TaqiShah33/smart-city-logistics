
import { useState } from 'react';
import { getDeliveryHistory } from '../api';

function DeliveryHistory({ deliveryId }) {
  const [isOpen, setIsOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [currentStatus, setCurrentStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleViewHistory() {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    setIsOpen(true);
    setLoading(true);
    setError('');

    try {
      const result = await getDeliveryHistory(deliveryId);

      setHistory(result.history || []);
      setCurrentStatus(result.currentStatus || '');
    } catch (err) {
      setError(err.message || 'Unable to load delivery history.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="delivery-history">
      <button
        type="button"
        className="history-button"
        onClick={handleViewHistory}
      >
        {isOpen ? 'Close History' : 'View History'}
      </button>

      {isOpen && (
        <div className="history-panel">
          <h3>Delivery Status History</h3>

          {currentStatus && (
            <p>
              <strong>Current Status:</strong>{' '}
              {currentStatus.replace('_', ' ')}
            </p>
          )}

          {loading && <p>Loading history...</p>}

          {error && <p className="form-message">{error}</p>}

          {!loading && !error && history.length === 0 && (
            <p>No status history recorded for this delivery yet.</p>
          )}

          {!loading && !error && history.length > 0 && (
            <div className="history-list">
              {history.map((item, index) => (
                <div className="history-item" key={item._id || index}>
                  <span className="history-marker">●</span>

                  <div>
                    <strong>
                      {item.status.replace('_', ' ')}
                    </strong>

                    <p>
                      {item.changedAt
                        ? new Date(item.changedAt).toLocaleString()
                        : 'Date unavailable'}
                    </p>

                    {item.note && <p>{item.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DeliveryHistory;
