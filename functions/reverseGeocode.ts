import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { lat, lng } = await req.json();

    if (!lat || !lng) {
      return Response.json({ error: 'Missing lat or lng' }, { status: 400 });
    }

    const apiKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
    if (!apiKey) {
      return Response.json({ error: 'Google Maps API key not configured' }, { status: 500 });
    }

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}&language=he`
    );
    const data = await response.json();

    if (data.results && data.results[0]) {
      const result = data.results[0];
      const addressComponents = result.address_components;
      
      const city = addressComponents.find(c => c.types.includes('locality'))?.long_name || '';
      const street = addressComponents.find(c => c.types.includes('route'))?.long_name || '';
      const streetNumber = addressComponents.find(c => c.types.includes('street_number'))?.long_name || '';
      
      return Response.json({
        address: `${street} ${streetNumber}`.trim(),
        city: city,
        formatted_address: result.formatted_address
      });
    }

    return Response.json({ error: 'No results found' }, { status: 404 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});