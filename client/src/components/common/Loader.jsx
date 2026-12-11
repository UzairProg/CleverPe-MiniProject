function Loader({ message = 'Loading...', className }) {
  return (
    <div className={className} role="status" aria-live="polite">
      {message}
    </div>
  );
}

export default Loader;