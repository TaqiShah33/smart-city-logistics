
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline
} from 'react-leaflet';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default Leaflet marker icons in Vite
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

function DeliveryMap({ deliveries = [] }) {
  const islamabadPosition = [33.7294, 73.0689];

  const validDeliveries = deliveries.filter(delivery => {
    const pickup = delivery.pickupLocation?.coordinates?.coordinates;
    const destination = delivery.deliveryLocation?.coordinates?.coordinates;

    return (
      Array.isArray(pickup) &&
      Array.isArray(destination) &&
      pickup.length === 2 &&
      destination.length === 2 &&
      pickup.every(Number.isFinite) &&
      destination.every(Number.isFinite)
    );
  });

  return (
    <div className="map-section">
      <h2>Live Delivery Tracking</h2>

      <p>
        View pickup and delivery locations across Islamabad.
      </p>

      <MapContainer
        center={islamabadPosition}
        zoom={12}
        scrollWheelZoom={true}
        style={{
          height: '450px',
          width: '100%',
          borderRadius: '12px'
        }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {validDeliveries.map(delivery => {
          const pickupCoordinates =
            delivery.pickupLocation.coordinates.coordinates;

          const destinationCoordinates =
            delivery.deliveryLocation.coordinates.coordinates;

          const pickupPosition = [
            pickupCoordinates[1],
            pickupCoordinates[0]
          ];

          const destinationPosition = [
            destinationCoordinates[1],
            destinationCoordinates[0]
          ];

          return (
            <div key={delivery._id}>
              <Marker position={pickupPosition}>
                <Popup>
                  <strong>Pickup Location</strong>
                  <br />
                  {delivery.pickupLocation.address}
                  <br />
                  Customer: {delivery.customer?.name || 'Unknown'}
                </Popup>
              </Marker>

              <Marker position={destinationPosition}>
                <Popup>
                  <strong>Delivery Destination</strong>
                  <br />
                  {delivery.deliveryLocation.address}
                  <br />
                  Status: {delivery.status}
                </Popup>
              </Marker>

              <Polyline
                positions={[
                  pickupPosition,
                  destinationPosition
                ]}
                color="#d9468f"
              />
            </div>
          );
        })}
      </MapContainer>

      <p className="map-count">
        Showing {validDeliveries.length} deliveries on the map.
      </p>
    </div>
  );
}

export default DeliveryMap;
