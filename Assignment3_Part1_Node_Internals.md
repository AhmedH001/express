# Assignment 3 — Part 1: Node Internals

## 1. What is the Node.js Event Loop?

The **Event Loop** is one of the main reasons Node.js can handle multiple tasks without blocking the entire application. Even though JavaScript runs on a single main thread, Node.js can still deal with several operations at the same time, such as reading files, handling network requests, or communicating with a database.

The Event Loop manages these asynchronous operations. When an operation finishes, its callback is placed in a queue and waits until the main thread is ready to execute it.

The Event Loop works through several phases:

1. **Timers:** Runs callbacks scheduled using `setTimeout()` and `setInterval()`.
2. **Pending callbacks:** Handles certain I/O callbacks that were postponed from previous operations, such as some TCP errors.
3. **Idle/Prepare:** Internal phases used by Node.js.
4. **Poll:** Handles most I/O-related callbacks, such as file and network operations. It can also wait for new I/O events.
5. **Check:** Runs callbacks scheduled using `setImmediate()`.
6. **Close callbacks:** Handles events related to closing resources, such as `socket.on('close')`.

Node.js also handles microtasks, including resolved Promises and `process.nextTick()`, at specific points during execution.

In simple terms, the Event Loop keeps checking which tasks are ready to run and makes sure they get executed without unnecessarily blocking the main thread.

---

## 2. What is Libuv and what role does it play in Node.js?

**Libuv** is a C library that works behind the scenes in Node.js. It provides many of the features that allow Node.js to handle asynchronous operations and work across different operating systems.

It mainly has three important responsibilities:

1. **Managing the Event Loop:** Libuv provides the event loop that helps Node.js manage and execute asynchronous callbacks.
2. **Managing the Thread Pool:** It maintains a pool of background threads, which has a default size of four. These threads handle certain tasks that cannot easily be handled asynchronously by the operating system, such as file system operations, some DNS lookups, encryption, and compression.
3. **Supporting Different Operating Systems:** Libuv handles the differences between operating systems. For example, it uses mechanisms such as epoll on Linux, kqueue on macOS, and IOCP on Windows. This allows developers to write Node.js applications without worrying too much about these platform differences.

To put it simply, **V8 executes JavaScript, while Libuv helps Node.js handle asynchronous operations, background tasks, and the Event Loop.**

---

## 3. How does Node.js handle asynchronous operations under the hood?

Let's take `fs.readFile()` as an example to understand what happens when Node.js performs an asynchronous operation.

1. First, the `fs.readFile()` function is called and executed on the main thread.
2. Node.js then handles the actual file-reading operation in the background, using the Libuv thread pool.
3. Since the main thread does not have to wait for the file to finish reading, it can continue executing the remaining JavaScript code.
4. Once the file has been read, Node.js makes the callback ready for execution.
5. The Event Loop eventually picks up the callback and executes it on the main JavaScript thread when it is ready.

This approach allows Node.js to handle many operations without having to wait for each one to finish.

For example, a server can receive several requests while waiting for files to be read or database operations to complete. That is one of the reasons Node.js is commonly used for applications that handle many simultaneous connections.

---

## 4. What is the difference between the Call Stack, Event Queue, and Event Loop?

These three concepts work together to control how JavaScript code is executed in Node.js.

**Call Stack**

The Call Stack keeps track of the functions currently being executed. It follows the LIFO (Last-In, First-Out) principle, which means the last function added to the stack is the first one to finish.

Since JavaScript normally executes code on one main thread, only one function can run on that thread at a time.

**Event Queue**

The Event Queues hold callbacks that are ready to run after their asynchronous operations have finished. For example, callbacks from timers, file operations, and `setImmediate()` can wait in their respective queues until they are ready to be executed.

**Event Loop**

The Event Loop coordinates everything. It manages the different phases and checks when callbacks are ready to run. When the JavaScript thread is available, it allows the appropriate callback to execute.

**A simple example to make the difference clearer:**

Imagine a chef working in a kitchen:

- The **Call Stack** is the dish the chef is currently preparing.
- The **Event Queues** are the orders waiting to be prepared.
- The **Event Loop** is like the waiter who brings the next order when the chef is ready.

This is a simple way to understand how the three parts work together.

---

## 5. What is the Node.js Thread Pool and how do you set the thread pool size?

The **Thread Pool** is a group of background threads managed by Libuv. Its default size is four threads.

These threads help Node.js perform certain operations without blocking the main JavaScript thread. Some examples include:

- File system operations, such as `fs.readFile()` and `fs.writeFile()`.
- DNS lookups using `dns.lookup()`.
- Cryptographic operations, such as `pbkdf2()` and `scrypt()`.
- Compression operations using the `zlib` module.

By default, the thread pool contains four threads, but we can increase its size using the `UV_THREADPOOL_SIZE` environment variable.

For example, to change the size to eight threads:

**Linux/macOS:**
```bash
UV_THREADPOOL_SIZE=8 node app.js
```

**Windows:**
```bash
set UV_THREADPOOL_SIZE=8 && node app.js
```

It can also be configured inside the application, but it must be done before the thread pool is initialized:

```javascript
process.env.UV_THREADPOOL_SIZE = 8;
```

The pool size can be configured between 1 and 1024.

Increasing the thread pool size can help when an application performs many operations that use the pool at the same time. For example, if all four default threads are busy, additional tasks have to wait until a thread becomes available.

However, increasing the number of threads does not always improve performance. It depends on the type of workload and the available system resources.

---

## 6. How does Node.js handle blocking and non-blocking code execution?

Node.js supports both blocking and non-blocking operations, but non-blocking code is generally preferred when building server-side applications.

**Non-blocking code (asynchronous)**

When Node.js executes non-blocking code, it does not wait for the operation to finish before moving to the next instruction. Instead, it handles the operation in the background and processes the result later using a callback, Promise, or `async/await`.

For example:

```javascript
// Non-blocking example
fs.readFile("users.json", () => {
    console.log("File read");
});

console.log("Done");
```

In this example, `"Done"` will usually be printed before `"File read"` because Node.js does not wait for the file-reading operation to finish.

**Blocking code (synchronous)**

Blocking code works differently. It forces Node.js to wait until the current operation is completed before continuing with the next instruction.

For example:

```javascript
// Blocking example
const data = fs.readFileSync("users.json");

console.log("Done");
```

Here, Node.js will not print `"Done"` until the file has been completely read.

The main problem with blocking operations is that they prevent the main thread from doing other work while the operation is running. In a server application, this could affect other users' requests as well.
