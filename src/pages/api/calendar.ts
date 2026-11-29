import type { APIRoute } from 'astro';
import { getPastProducts } from '../../libs/getPastProducts.js';

export const GET: APIRoute = async () => {
  try {
    const pastProducts = await getPastProducts();

    return new Response(JSON.stringify(pastProducts), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Past products API error:', error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
};
