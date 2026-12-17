
import { useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Circle,
  CircleMarker,
  useMapEvents
} from 'react-leaflet';

import { getNearbyDeliveries } from '../api';
import 'leaflet/dist/leaflet.css';

const DEFAULT_LOCATION = [33.7294, 73.0689];
const SEARCH_RADIUS = 5000;

// Handles clicks on the map
function MapClickHandler({ onLocationSelect }) {
  useMapEvents({
    click(event) {
      const { lat, lng } = event.latlng;
      onLocationSelect(lat, lng);
    }
  });

  return null;
}

function NearbyDeliveries() {
  const [selectedLocation, setSelectedLocation] = useState({
    latitude: DEFAULT_LOCATION[0],
    longitude: DEFAULT_LOCATION[1]
  });

  const [nearbyDeliveries, setNearbyDeliveries] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Search deliveries within 5 km
  async function searchNearby(latitude, longitude) {
    setSelectedLocation({ latitude, longitude });
    setLoading(true);
    setMessage('Searching for nearby deliveries...');
    setHasSearched(true);
    setNearbyDeliveries([]);

    try {
      const result = await getNearbyDeliveries(
        longitude,
        latitude,
        SEARCH_RADIUS
      );

      const records = result.data || [];

      setNearbyDeliveries(records);
      setMessage(
        `Found ${result.count ?? records.length} deliveries within 5 km.`
      );
    } catch (error) {
      setNearbyDeliveries([]);
      setMessage(error.message || 'Nearby search failed.');
    } finally {
      setLoading(false);
    }
  }

  // Called automatically when the user clicks the map
  function handleMapClick(latitude, longitude) {
    searchNearby(latitude, longitude);
  }

  return (
    <div className="assignment-container nearby-container">

      <h2>Nearby Delivery Search</h2>

      <p>
        Click anywhere on the map to find deliveries
        within a 5 km radius of that location.
      </p>

      <div className="nearby-map-info">
        <strong>Search radius: 5 km</strong>

        <p>
          Latitude: {selectedLocation.latitude.toFixed(5)}
        </p>

        <p>
          Longitude: {selectedLocation.longitude.toFixed(5)}
        </p>
      </div>

      <div
        className="nearby-map"
        style={{
          height: '450px',
          width: '100%',
          borderRadius: '10px',
          overflow: 'hidden'
        }}
      >
        <MapContainer
          center={DEFAULT_LOCATION}
          zoom={12}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler onLocationSelect={handleMapClick} />

          <Circle
            center={[
              selectedLocation.latitude,
              selectedLocation.longitude
            ]}
            radius={SEARCH_RADIUS}
            pathOptions={{
              color: '#2563eb',
              fillColor: '#3b82f6',
              fillOpacity: 0.15
            }}
          />

          <CircleMarker
            center={[
              selectedLocation.latitude,
              selectedLocation.longitude
            ]}
            radius={8}
            pathOptions={{
              color: '#ffffff',
              weight: 2,
              fillColor: '#2563eb',
              fillOpacity: 1
            }}
          />
        </MapContainer>
      </div>

      {loading && (
        <p role="status">Searching nearby deliveries...</p>
      )}

      {message && !loading && (
        <p role="status">{message}</p>
      )}

      {hasSearched && !loading && nearbyDeliveries.length > 0 && (
        <div className="nearby-results">

          <h3>Nearby Deliveries ({nearbyDeliveries.length})</h3>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Serial No.</th>
                  <th>Customer</th>
                  <th>Pickup Location</th>
                  <th>Status</th>
                  <th>Delivery Fee</th>
                  <th>Delivery Agent</th>
                </tr>
              </thead>

              <tbody>
                {nearbyDeliveries.map((delivery, index) => (
                  <tr key={delivery._id}>
                    <td>{index + 1}</td>

                    <td>
                      {delivery.customer?.name || 'Unknown'}
                    </td>

                    <td>
                      {delivery.pickupLocation?.address || 'N/A'}
                    </td>

                    <td>
                      <span className={`status-badge ${delivery.status}`}>
                        {delivery.status?.replace('_', ' ')}
                      </span>
                    </td>

                    <td>
                      Rs. {delivery.deliveryFee ?? 'N/A'}
                    </td>

                    <td>
                      {delivery.deliveryAgent?.name || 'Not Assigned'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {hasSearched && !loading && nearbyDeliveries.length === 0 && (
        <p>No deliveries found within this 5 km region.</p>
      )}

    </div>
  );
}

export default NearbyDeliveries;
