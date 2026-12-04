import { Route, Routes } from 'react-router-dom';

export function App() {
  return (
    <Routes>
      <Route path="*" element={<h1>StreamLite</h1>} />
    </Routes>
  );
}
