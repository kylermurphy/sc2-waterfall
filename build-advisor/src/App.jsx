import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import BuildAdvisor from "./BuildAdvisor";

// The tutorial pulls in markdown and syntax highlighting, so load it on demand.
const BuildJsonTutorial = lazy(() =>
  import("./pages/BuildJsonTutorial").then(m => ({ default: m.BuildJsonTutorial }))
);

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<BuildAdvisor />} />
          <Route path="/tutorial" element={<BuildJsonTutorial />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
