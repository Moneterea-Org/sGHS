// Force runtime rendering - prevent static generation
export const dynamic = 'force-dynamic';
export const dynamicParams = true;
export const revalidate = 0;

// Prevent static generation by making it async
export default async function NotFound() {
  // Ensure this is always rendered at runtime, not statically
  await Promise.resolve();
  
  // Use a simple div with minimal styling to avoid any component dependencies
  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      minHeight: '100vh', 
      gap: '0.5rem', 
      textAlign: 'center',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 600, margin: 0 }}>Page not found.</h1>
      <p style={{ color: '#666', margin: 0 }}>
        The page you are looking for could not be found.
      </p>
      <a
        href="/dashboard/default"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          padding: '0.5rem 1rem',
          borderRadius: '0.375rem',
          border: '1px solid #e5e7eb',
          backgroundColor: '#fff',
          textDecoration: 'none',
          fontSize: '0.875rem',
          fontWeight: 500,
          marginTop: '0.5rem',
        }}
      >
        Go back home
      </a>
    </div>
  );
}
