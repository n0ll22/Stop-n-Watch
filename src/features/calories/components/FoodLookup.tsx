import { FiCamera, FiSearch } from 'react-icons/fi';
import BarcodeCameraScanner from './BarcodeCameraScanner';
import { foodProductKey } from '../caloriesUtils';
import type { CaloriesPageState } from '../useCaloriesPage';

type Props = {
  state: Pick<CaloriesPageState,
    | 'formMode'
    | 'draft'
    | 'setDraft'
    | 'lookupLoading'
    | 'lookupError'
    | 'lookupProduct'
    | 'lookupSource'
    | 'nameSearchTerm'
    | 'setNameSearchTerm'
    | 'nameSearchResults'
    | 'nameSearchLoading'
    | 'nameSearchError'
    | 'nameSearchComplete'
    | 'cameraOpen'
    | 'setCameraOpen'
    | 'catalogFieldsLocked'
    | 'openManualForm'
    | 'findFood'
    | 'searchByName'
    | 'selectNameSearchResult'
    | 'handleBarcodeDetected'
  >;
};

const FoodLookup = ({ state }: Props) => {
  const {
    formMode,
    draft,
    setDraft,
    lookupLoading,
    lookupError,
    lookupProduct,
    lookupSource,
    nameSearchTerm,
    setNameSearchTerm,
    nameSearchResults,
    nameSearchLoading,
    nameSearchError,
    nameSearchComplete,
    cameraOpen,
    setCameraOpen,
    catalogFieldsLocked,
    openManualForm,
    findFood,
    searchByName,
    selectNameSearchResult,
    handleBarcodeDetected,
  } = state;

  return (
    <>
      {formMode === 'lookup' && (
        <>
          <div className="calories-name-search">
            <label className="calories-field">
              <span>Search food by name</span>
              <input
                className="field-control"
                type="search"
                autoComplete="off"
                value={nameSearchTerm}
                onChange={(event) => setNameSearchTerm(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    void searchByName();
                  }
                }}
                placeholder="e.g. apple or oatmeal"
              />
            </label>
            <button className="button button--primary" type="button" onClick={() => void searchByName()} disabled={lookupLoading || nameSearchLoading}>
              <FiSearch aria-hidden="true" />
              {nameSearchLoading ? 'Searching…' : 'Search by name'}
            </button>
          </div>
          {nameSearchError && (
            <p className="calories-name-search-message calories-name-search-message--error" role="alert">
              {nameSearchError}
            </p>
          )}
          {nameSearchLoading && (
            <p className="calories-name-search-message" role="status">
              Searching saved foods and Open Food Facts…
            </p>
          )}
          {nameSearchComplete && nameSearchResults.length === 0 && !nameSearchError && (
            <p className="calories-name-search-message" role="status">
              No matching foods found.
            </p>
          )}
          {nameSearchResults.length > 0 && (
            <ul className="calories-name-search-results" aria-label="Food name search results">
              {nameSearchResults.map((result) => (
                <li key={`${result.source}:${foodProductKey(result.product)}`}>
                  <button className="calories-name-search-result" type="button" onClick={() => selectNameSearchResult(result)}>
                    <span className="calories-name-search-result-copy">
                      <strong>{result.product.name}</strong>
                      {result.product.brand && <small>{result.product.brand}</small>}
                    </span>
                    <span className="calories-name-search-result-info">
                      <strong>{result.product.caloriesPer100g.toFixed(0)} kcal / 100 g</strong>
                      <small>{result.source === 'saved' ? 'Saved food' : 'Open Food Facts'}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {formMode === 'lookup' && (
        <div className="calories-barcode-row">
          <label className="calories-field">
            <span>Food barcode (UPC/EAN)</span>
            <input
              className="field-control"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={draft.barcode}
              readOnly={catalogFieldsLocked && Boolean(lookupProduct)}
              onChange={(event) => setDraft({ ...draft, barcode: event.currentTarget.value })}
              placeholder="Scan or enter 8–14 digits"
            />
          </label>
          <div className="calories-barcode-actions">
            <button className="button button--primary" type="button" onClick={() => void findFood()} disabled={lookupLoading || nameSearchLoading}>
              <FiSearch aria-hidden="true" />
              {lookupLoading ? 'Searching…' : 'Find food'}
            </button>
            <button className="button" type="button" onClick={() => setCameraOpen(true)} disabled={lookupLoading || nameSearchLoading}>
              <FiCamera aria-hidden="true" />
              Scan with camera
            </button>
          </div>
        </div>
      )}

      {cameraOpen && <BarcodeCameraScanner onDetected={handleBarcodeDetected} onClose={() => setCameraOpen(false)} />}

      {lookupError && (
        <div className="calories-lookup-error" role="alert">
          <p>{lookupError}</p>
          {formMode === 'lookup' && (
            <button className="button" type="button" onClick={openManualForm}>
              Add manually instead
            </button>
          )}
        </div>
      )}

      {lookupProduct && (
        <div className="calories-product-found">
          <strong>{lookupProduct.name}</strong>
          {lookupProduct.brand && <span>{lookupProduct.brand}</span>}
          <span>{lookupProduct.caloriesPer100g} kcal per 100 g</span>
          {lookupProduct.servingSize && <small>Serving: {lookupProduct.servingSize}</small>}
          {lookupSource === 'saved' ? (
            <small>From your saved foods</small>
          ) : (
            <a href="https://world.openfoodfacts.org/" target="_blank" rel="noreferrer">
              Source: Open Food Facts
            </a>
          )}
        </div>
      )}
    </>
  );
};

export default FoodLookup;
