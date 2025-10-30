const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000; // <-- THIS IS THE ONLY CHANGE

// === Middleware ===
app.use(cors());
app.use(express.json());

// =================================================================
// === SECTION 1: INVENTORY CHECKER APIS ===
// =================================================================

const INVENTORY_API_URL = 'http://inventory-master-svc.fccp-ng-fulfillment-promise-prod.fkcloud.in/v1/availability/get?filter=GET_ALL&grouping=LISTING_ID&include_disabled_sources=true';
const SOURCE_API_URL = 'http://source-master-svc.fccp-ng-fulfillment-promise-prod.fkcloud.in/v3/sources/';

const INVENTORY_HEADERS = {
    'X-Flipkart-Client': 'test',
    'filter': 'GET_ALL',
    'Content-Type': 'application/json'
};

// --- Endpoint 1.1: Get Inventory ---
app.post('/api/inventory', async (req, res) => {
    try {
        const { listing_id } = req.body;
        if (!listing_id) {
            return res.status(400).json({ error: 'listing_id is required' });
        }
        const apiBody = [{
            "listing_id": listing_id, "source_id": null, "aspects": ["SELLER"],
            "package_ids": null, "lot_ids": null, "sync_params": {}, "sync_sources": []
        }];

        console.log(`Forwarding request for Listing ID: ${listing_id}`);
        const response = await axios.post(INVENTORY_API_URL, apiBody, {
            headers: INVENTORY_HEADERS
        });
        res.json(response.data);

    } catch (error) {
        console.error('Inventory API Error:', error.message);
        res.status(500).json({ error: 'Failed to fetch inventory' });
    }
});

// --- Endpoint 1.2: Get Source Details ---
app.get('/api/source/:sourceId', async (req, res) => {
    try {
        const { sourceId } = req.params;
        console.log(`Forwarding request for Source ID: ${sourceId}`);
        const response = await axios.get(`${SOURCE_API_URL}${sourceId}`, {
            headers: { 'X-Flipkart-Client': 'test' }
        });
        res.json(response.data);
    } catch (error) {
        console.error('Source API Error:', error.message);
        res.status(500).json({ error: 'Failed to fetch source details' });
    }
});


// =================================================================
// === SECTION 2: SERVICEABILITY CHECKER APIS ===
// =================================================================

const ZULU_API_URL = 'http://zulu-server-1.fccp-ng-catalog-zulu-prod.fkcloud.in/views';
const GEO_API_URL = 'http://fcc-geo-integration-svc.fcci-ng-fulfil-promise-prod.fkcloud.in/postal_codes/';

const ZULU_HEADERS = {
    'z-requestId': '123-123-123',
    'z-timestamp': '172235261900',
    'z-clientId': 'scm.symphony',
    'Content-Type': 'application/json'
};

// --- Endpoint 2.1: Get LRN (Zulu API) ---
app.get('/api/serviceability/zulu', async (req, res) => {
    try {
        const { listingId } = req.query; 
        if (!listingId) {
            return res.status(400).json({ error: 'listingId is required' });
        }
        
        const params = {
            viewNames: 'fulfilment_centric',
            entityIds: listingId
        };
        
        console.log(`Forwarding request for Zulu data (LRN): ${listingId}`);
        const response = await axios.get(ZULU_API_URL, {
            headers: ZULU_HEADERS,
            params: params,
            data: {} 
        });
        res.json(response.data);

    } catch (error) {
        console.error('Zulu API Error:', error.message);
        res.status(500).json({ error: 'Failed to fetch Zulu data' });
    }
});

// --- Endpoint 2.2: Get Geo Details (Geo API) ---
app.get('/api/serviceability/geo/:pincode', async (req, res) => {
    try {
        const { pincode } = req.params;
        console.log(`Forwarding request for Geo data (Pincode): ${pincode}`);
        
        const response = await axios.get(`${GEO_API_URL}${pincode}`);
        res.json(response.data);

    } catch (error) {
        console.error('Geo API Error:', error.message);
        res.status(500).json({ error: 'Failed to fetch Geo data' });
    }
});


// --- Start the server ---
app.listen(PORT, () => {
    console.log(`Proxy server is running on port ${PORT}`);
});