import React, { useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import "./App.css";

export default function App() {
  const [file, setFile] = useState(null);

  const handleFileChange = (e) => setFile(e.target.files[0]);

  const processData = (rows) => {
    const H = rows[0] || [];
    const idx = (h) => H.indexOf(h);
    const get = (row, h) => {
      const i = idx(h);
      return i >= 0 ? row[i] : "";
    };

    const parseDate = (s) => {
      if (!s) return null;
      const dISO = new Date(s);
      if (!Number.isNaN(dISO.getTime())) return dISO;
      const mdy = s.split(/[\/\-]/);
      if (mdy.length === 3) {
        const [m, d, y] = mdy.map((t) => t.trim());
        const dte = new Date(+y, +m - 1, +d);
        if (!Number.isNaN(dte.getTime())) return dte;
      }
      return null;
    };

    const targetHeaders = [
      "Date","Trip No.","Member's Name",
      "Requested Time Pickup","Requested Late Dropoff",
      "Pick-up Time","Origins","Drop-off Time","Destination",
      "Total Mileage","Client Signature","Member Unable to Sign UTS?","Pickup Comments",
      "Direct Distance","Passenger Types","Space Types","Driver","Outcome","Has Note","Purpose","Provider Cost"
    ];

    const out = [targetHeaders];

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || !row.some(Boolean)) continue;

      const tripNo = get(row, "Booking Id");
      const member = get(row, "Client Name") || "";
      let memberFmt = member;
      if (member && !member.includes(",") && member.includes(" ")) {
        const parts = member.trim().split(/\s+/);
        if (parts.length >= 2) {
          memberFmt = `${parts.at(-1).replace(/,$/, "")}, ${parts.slice(0, -1).join(" ")}`;
        }
      }

      const reqTimePickup = get(row, "Requested Time Pickup");
      const reqLateDropoff = get(row, "Requested Late Dropoff");

      const origins = [
        get(row, "Site Name(orig)"),
        get(row, "Origin"),
        // get(row, "City (Orig)"),  // intentionally commented out
        get(row, "Phone Pickup"),
      ].filter(Boolean).join("\n");

      const destination = [
        get(row, "Site Name(dest)"),
        get(row, "Destination"),
        //get(row, "City (Dest)"),
        get(row, "Phone Dropoff"),
      ].filter(Boolean).join("\n");

      const dateRaw = get(row, "Date");
      const dObj = parseDate(dateRaw);
      const dateDisp = dObj
        ? dObj.toLocaleDateString("en-US", { year: "numeric", month: "numeric", day: "numeric" })
        : (dateRaw || "");

      const pickUpTime = "";        
      const dropOffTime = "";       
      const totalMileage = "";      
      const clientSignature = "";   
      const uts = "";               
      const pickupComments = get(row, "Comments");          

      // Strip "mi" or " miles" from Direct Distance
      let directDistance = get(row, "Direct Distance");
      if (directDistance) {
        directDistance = directDistance
          .toString()
          .replace(/\s*mi(?:les?)?$/i, "")  // remove 'mi', 'mile', 'miles' with/without space
          .trim();
      }

      const passengerTypes = get(row, "Passenger Types");
      const spaceTypes = get(row, "Space Types");
      const driverManual = "";      
      const outcomeManual = "";     
      const hasNoteManual = "";     
      const purpose = get(row, "Purpose");
      const providerCostManual = ""; 

      out.push([
        dateDisp,             // Date
        tripNo,               // Trip No.
        memberFmt,            // Member's Name
        reqTimePickup,        // Requested Time Pickup
        reqLateDropoff,       // Requested Late Dropoff
        pickUpTime,           // Pick-up Time (manual)
        origins,              // Origins
        dropOffTime,          // Drop-off Time (manual)
        destination,          // Destination
        totalMileage,         // Total Mileage (manual)
        clientSignature,      // Client Signature (manual)
        uts,                  // Member Unable to Sign UTS? (manual)
        pickupComments,       // Pickup Comments
        directDistance,       // Direct Distance (cleaned)
        passengerTypes,       // Passenger Types
        spaceTypes,           // Space Types
        driverManual,         // Driver (manual)
        outcomeManual,        // Outcome (manual)
        hasNoteManual,        // Has Note (manual)
        purpose,              // Purpose
        providerCostManual    // Provider Cost (manual)
      ]);
    }

    return out;
  };

  const formatAndDownloadXLSX = (matrix) => {
    const ws = XLSX.utils.aoa_to_sheet(matrix);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Processed Trips");
    XLSX.writeFile(wb, "converted-trip-file.xlsx");
  };

  const processCSV = () => {
    if (!file) return;
    new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => reject(new Error("Processing timed out after 20 seconds")), 20000);
      Papa.parse(file, {
        complete: (results) => {
          clearTimeout(timeoutId);
          resolve(results);
        },
        error: (error) => {
          clearTimeout(timeoutId);
          reject(error);
        }
      });
    })
      .then(({ data }) => {
        const processed = processData(data);
        formatAndDownloadXLSX(processed);
      })
      .catch(console.error);
  };

  return (
    <div className="group-1">
      <input className="choose" type="file" onChange={handleFileChange} accept=".csv" />
      <button className="button" onClick={processCSV}>Process → XLSX</button>
    </div>
  );
}