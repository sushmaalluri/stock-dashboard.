import React, { useEffect, useState } from "react";
import { useTable, useSortBy, usePagination } from "react-table";

function StockTable() {
  const [stocks, setStocks] = useState([]);   // stores fetched stock data
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch data from backend
  useEffect(() => {
    fetch("http://127.0.0.1:8000/scheduler-data") // make sure this matches your backend
      .then(res => {
        if (!res.ok) throw new Error("Network response was not ok");
        return res.json();
      })
      .then(data => {
        console.log("Fetched data:", data); // check in console
        // Adjust this line to match your backend JSON key
        setStocks(data.data || []); 
        setLoading(false);
      })
      .catch(err => {
        console.error("Fetch error:", err);
        setError(err);
        setLoading(false);
      });
  }, []);

  // React-table hooks
  const columns = React.useMemo(
    () => [
      { Header: "Symbol", accessor: "symbol" },
      { Header: "Current Price", accessor: "current_price" },
      { Header: "52-Week High", accessor: "fifty_two_week_high" },
      { Header: "% Below High", accessor: "percent_below_high" }
    ],
    []
  );

  const tableInstance = useTable(
    { columns, data: stocks, initialState: { pageSize: 20 } },
    useSortBy,
    usePagination
  );

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    page,
    prepareRow,
    canPreviousPage,
    canNextPage,
    pageOptions,
    nextPage,
    previousPage,
    state: { pageIndex },
  } = tableInstance;

  // Conditional rendering after hooks
  if (loading) return <div>Loading stock data...</div>;
  if (error) return <div>Error fetching data: {error.message}</div>;
  if (!stocks || stocks.length === 0) return <div>No stock data available</div>;

  // Render table
  return (
    <div style={{ padding: "20px" }}>
      <h2>S&P 500 Stocks</h2>
      <table {...getTableProps()} style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          {headerGroups.map(headerGroup => (
            <tr {...headerGroup.getHeaderGroupProps()}>
              {headerGroup.headers.map(column => (
                <th
                  {...column.getHeaderProps(column.getSortByToggleProps())}
                  style={{ border: "1px solid #ccc", padding: "8px", background: "#f2f2f2" }}
                >
                  {column.render("Header")}
                  <span>{column.isSorted ? (column.isSortedDesc ? " 🔽" : " 🔼") : ""}</span>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody {...getTableBodyProps()}>
          {page.map(row => {
            prepareRow(row);
            return (
              <tr {...row.getRowProps()}>
                {row.cells.map(cell => (
                  <td {...cell.getCellProps()} style={{ border: "1px solid #ccc", padding: "8px", textAlign: "center" }}>
                    {cell.render("Cell")}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>

      <div style={{ marginTop: "10px" }}>
        <button onClick={() => previousPage()} disabled={!canPreviousPage}>Previous</button>{" "}
        <button onClick={() => nextPage()} disabled={!canNextPage}>Next</button>
        <span> Page {pageIndex + 1} of {pageOptions.length} </span>
      </div>
    </div>
  );
}

export default StockTable;