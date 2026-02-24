import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { address, city } = await req.json();

    if (!address && !city) {
      return Response.json({ error: 'Address or city required' }, { status: 400 });
    }

    const apiKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
    if (!apiKey) {
      return Response.json({ error: 'API key not configured' }, { status: 500 });
    }

    // Format query
    const query = address ? `${address}, ${city}` : city;
    
    // Call Google Geocoding API
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${apiKey}&language=he&region=IL`
    );

    const data = await response.json();

    if (data.status !== 'OK' || !data.results || data.results.length === 0) {
      return Response.json({ error: 'Location not found' }, { status: 404 });
    }

    const result = data.results[0];
    const { lat, lng } = result.geometry.location;

    // Extract city and formatted address
    const addressComponents = result.address_components;
    let extractedCity = city;
    
    // Try to find the city from address components
    for (const component of addressComponents) {
      if (component.types.includes('locality')) {
        extractedCity = component.long_name;
        break;
      }
    }

    return Response.json({
      lat,
      lng,
      address: result.formatted_address,
      city: extractedCity
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});