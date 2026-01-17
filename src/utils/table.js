import Table from 'cli-table3';

/**
 * Prints a formatted table to stdout.
 * @param {string[]} headers 
 * @param {string[][]} rows 
 */
export function printTable(headers, rows) {
    const table = new Table({
        head: headers,
        style: {
            head: ['cyan'],
            border: ['grey'],
        }
    });

    table.push(...rows);
    console.log(table.toString());
}
