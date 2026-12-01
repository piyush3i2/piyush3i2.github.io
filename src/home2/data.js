// All content for /home2. Sourced from the CV, GitHub READMEs and the classic site.

export const profile = {
  name: 'Piyush Singh',
  first: 'PIYUSH',
  last: 'SINGH',
  admNo: '24JE0832',
  role: 'Analog & mixed-signal IC design / RTL / embedded hardware',
  intro:
    'ECE undergraduate at IIT (ISM) Dhanbad. I design CMOS circuits in Cadence, write RTL for hardware accelerators, and bring up firmware on the lab bench.',
  email: 'piyushsingh0832@gmail.com',
  phone: '+91 923-657-2455',
  phoneHref: 'tel:+919236572455',
  quote: 'Striving to innovate, learn, and create solutions that matter.',
  github: 'https://github.com/piyush3i2',
  linkedin: 'https://www.linkedin.com/in/piyush-singh-95bba1321/',
  resume: '/cv/Piyush_Singh_Resume.pdf',
  cgpa: 8.97,
}

export const chapters = [
  { id: 'prologue', label: 'Prologue', toast: null },
  { id: 'status', label: 'Status Window', toast: 'Gate cleared. Status window unlocked.' },
  { id: 'log', label: 'Level-Up Log', toast: 'Growth record retrieved.' },
  { id: 'quests', label: 'Quest Log', toast: '2 quests completed.' },
  { id: 'gates', label: 'Gates Cleared', toast: '8 gates detected in this region.' },
  { id: 'lab', label: 'Stability Lab', toast: 'Anomaly detected: an amplifier is ringing.' },
  { id: 'skills', label: 'Skills', toast: 'Skill list synchronised.' },
  { id: 'next', label: 'Next Quests', toast: 'New quests have appeared.' },
  { id: 'arise', label: 'Arise', toast: 'Shadow extraction is possible.' },
]

/*
  Next Quests: the skill tree. Cleared and active nodes come from the CV and
  repos; locked nodes are the intended direction. Edit freely.
  col = tier (left to right), row = vertical slot (0..4).
*/
export const roadmap = {
  nodes: [
    { id: 'opamp', col: 0, row: 0.5, state: 'cleared', title: 'Two-stage op-amp', tag: 'GPDK180', desc: '70 dB, >500 MHz GBW. Stability root-caused to the compensation network.' },
    { id: 'bandgap', col: 0, row: 2, state: 'cleared', title: 'Bandgap reference', tag: 'GPDK090', desc: '1.168 V, ~105 ppm/C across -50 to 150 C.' },
    { id: 'pcb', col: 0, row: 3.5, state: 'cleared', title: 'PCB + firmware', tag: 'KiCad / STM32', desc: 'Dev board, SpO2 sensor, macro pad, WIN-CoE sensor bring-up.' },
    { id: 'cnn', col: 1, row: 3, state: 'active', progress: 0.55, title: 'CNN accelerator', tag: 'SystemVerilog', desc: 'Parallel MAC datapath for a tiny LeNet, ~600-cycle target.' },
    { id: 'photonic', col: 1, row: 4.3, state: 'active', progress: 0.35, title: 'Photonic ICs', tag: 'DRDO SAG', desc: 'PIC fundamentals and quantum key distribution.' },
    { id: 'layout', col: 1, row: 0.2, state: 'locked', title: 'Layout, DRC / LVS', tag: 'Virtuoso XL', desc: 'Take a schematic to a clean, verified physical layout.' },
    { id: 'ldo', col: 1, row: 1.6, state: 'locked', title: 'LDO regulator', tag: 'Analog', desc: 'Reuse the op-amp and bandgap as error amp and reference.' },
    { id: 'adc', col: 2, row: 2.6, state: 'locked', title: 'SAR ADC', tag: 'Mixed-signal', desc: 'Comparator, capacitive DAC and SAR logic: analog meets RTL.' },
    { id: 'tapeout', col: 3, row: 1.6, state: 'boss', title: 'First tape-out', tag: 'Open PDK', desc: 'Silicon that leaves the simulator.' },
    { id: 'class', col: 4, row: 1.6, state: 'final', title: 'Analog IC Designer', tag: 'Class change', desc: 'The job the System has been pointing at.' },
  ],
  edges: [
    ['opamp', 'layout'],
    ['opamp', 'ldo'],
    ['bandgap', 'ldo'],
    ['pcb', 'cnn'],
    ['pcb', 'photonic'],
    ['ldo', 'adc'],
    ['cnn', 'adc'],
    ['layout', 'tapeout'],
    ['ldo', 'tapeout'],
    ['adc', 'tapeout'],
    ['tapeout', 'class'],
  ],
}

export const status = {
  job: 'Hardware Engineer',
  jobSub: 'Analog / Digital',
  title: 'Root-Cause Hunter',
  guild: 'IIT (ISM) Dhanbad',
  guildSub: 'Electronics & Communication',
  party: 'EC IoT Club',
  partySub: 'Member, IoT and embedded builds',
  level: '03',
  levelSub: '3rd year, B.Tech',
  stats: [
    { key: 'ANA', name: 'Analog IC', value: 88, note: 'Op-amps, bandgaps, biasing, stability' },
    { key: 'DIG', name: 'Digital / RTL', value: 76, note: 'SystemVerilog datapaths, FPGA' },
    { key: 'EMB', name: 'Embedded', value: 84, note: 'STM32, RP2040, ESP32 firmware' },
    { key: 'SIG', name: 'Signals', value: 78, note: 'PPG conditioning, filtering, DSP' },
    { key: 'LAB', name: 'Bench', value: 86, note: 'Scopes, DAQ, I2C / SPI / UART debug' },
  ],
}

export const levelLog = [
  { year: '2022', title: 'Class X', place: 'Gurukul Academy, Lucknow', value: '98.4%', kind: 'LEVEL UP' },
  { year: '2024', title: 'Class XII', place: 'Gurukul Academy, Lucknow', value: '93.2%', kind: 'LEVEL UP' },
  { year: '2024', title: 'JEE', place: 'National entrance examination', value: 'Top 1%', kind: 'RANK UP' },
  {
    year: '2024',
    title: 'B.Tech, Electronics & Communication',
    place: 'IIT (ISM) Dhanbad',
    value: 'CGPA 8.97',
    kind: 'JOB CHANGE',
  },
  { year: '2026', title: 'Hardware Engineering Intern', place: 'WIN-CoE, Dhanbad', value: 'Feb - Jul', kind: 'QUEST' },
  { year: '2026', title: 'Research Intern', place: 'DRDO - Scientific Analysis Group', value: 'May - Jul', kind: 'QUEST' },
  { year: '2028', title: 'Graduation', place: 'Expected May 2028', value: 'Pending', kind: 'NEXT LEVEL', pending: true },
]

export const quests = [
  {
    id: 'win',
    type: 'Job Quest',
    title: 'Hardware Engineering Intern',
    issuer: 'Wadhwani Innovation Network, Centre of Excellence',
    short: 'WIN-CoE',
    period: 'Feb 2026 - Jul 2026',
    place: 'Dhanbad (remote from May 2026)',
    objectives: [
      'Write C/C++ firmware for STM32 microcontrollers to interface with industrial sensors',
      'Stream real-time sensor data into an AI-driven digital twin of mining dump trucks',
      'Debug I2C, SPI and UART links on the bench with an oscilloscope until data is reliable',
    ],
    reward: 'Bench debugging, sensor bring-up, STM32 HAL',
  },
  {
    id: 'drdo',
    type: 'Hidden Quest',
    title: 'Research Intern',
    issuer: 'DRDO, Scientific Analysis Group',
    short: 'DRDO SAG',
    period: 'May 2026 - Jul 2026',
    place: 'New Delhi',
    objectives: [
      'Study photonic integrated circuits: working principles and use in high-speed optical links',
      'Review quantum key distribution protocols and their role in secure communication',
    ],
    reward: 'Quantum communication, photonic ICs',
  },
]

export const gates = [
  {
    id: 'cnn',
    rank: 'S',
    status: 'In progress',
    type: 'Digital Logic Design',
    title: 'CNN Hardware Accelerator',
    short: 'Custom RTL accelerator for a tiny LeNet, built to beat software on latency.',
    drops: [
      ['Input', '8 x 8'],
      ['Kernel', '3 x 3'],
      ['Target', '~600 cycles'],
    ],
    tags: ['SystemVerilog', 'RTL', 'FPGA', 'Python'],
    detail: [
      'Designing a custom RTL hardware accelerator for a simplified LeNet model to increase subsystem processing speed.',
      'Parallel datapath processes 8 x 8 image inputs with 3 x 3 convolution kernels, targeting an execution latency of about 600 clock cycles.',
      'Hand-written MAC unit (plus a baseline for comparison), requantisation stage, and single- and dual-clock 1R1W RAMs.',
      'A Python reference model of the tiny LeNet is used to check the hardware output bit for bit.',
    ],
    repo: 'https://github.com/piyush3i2/CNN-Accelerator',
  },
  {
    id: 'opamp',
    rank: 'A',
    status: 'Cleared',
    type: 'Analog IC / GPDK180',
    title: 'Two-Stage CMOS Amplifier',
    short: 'Folded-cascode input, push-pull output, characterised like a datasheet.',
    drops: [
      ['DC gain', '70 dB'],
      ['GBW', '>500 MHz'],
      ['CMRR', '73 dB'],
    ],
    tags: ['Cadence Virtuoso', 'Spectre', 'GPDK180'],
    specs: [
      ['Supply', '1.8 V'],
      ['DC gain', '70 dB'],
      ['GBW', '~501 - 538 MHz'],
      ['Slew rate (rise / fall)', '101.4 / 126.1 V/us'],
      ['CMRR', '73 dB'],
      ['PSRR+ / PSRR-', '53 / 62.4 dB'],
      ['Input noise', '~22 nV/rtHz'],
      ['Power', '421.6 uW'],
    ],
    detail: [
      'Two-stage op-amp with a folded-cascode-style input stage and push-pull output, in GPDK180 at 1.8 V.',
      'Every spec measured with its own testbench: DC-servo loop for open-loop gain, unity buffer for ICMR and slew, supply-injected AC for PSRR.',
      'Traced a low phase margin (~25 - 30 deg) to the Miller capacitor having no nulling resistor, which leaves the RHP zero uncancelled. Confirmed by ringing in the step response; fixed by sizing a series compensation resistor.',
    ],
    repo: 'https://github.com/piyush3i2/opamp-two-stage-gpdk180',
  },
  {
    id: 'bandgap',
    rank: 'A',
    status: 'Cleared',
    type: 'Analog IC / GPDK090',
    title: 'Bandgap Voltage Reference',
    short: 'BJT PTAT + CTAT reference that holds its voltage from -50 to 150 C.',
    drops: [
      ['Vref', '1.168 V'],
      ['TC', '~105 ppm/C'],
      ['Power', '29.2 uW'],
    ],
    tags: ['Cadence Virtuoso', 'Spectre', 'GPDK090'],
    specs: [
      ['Supply', '1.8 V'],
      ['Vref at 27 C', '1.168 V'],
      ['Temp. coefficient', '~105 ppm/C'],
      ['Range', '-50 C to 150 C'],
      ['PSRR (low freq.)', '23.5 dB'],
      ['Line regulation', '67.26 mV/V'],
      ['Startup time', '~23 us'],
      ['Power', '29.24 uW'],
    ],
    detail: [
      'Classic bipolar delta-VBE core with PMOS current-mirror biasing: PTAT voltage across R1 summed with a CTAT VBE term.',
      'Self-biased through its own feedback loop, so residual supply sensitivity traces back to finite mirror output impedance, not a resistive VDD path.',
      'Vref of 1.168 V sits close to the silicon bandgap extrapolated to 0 K, a sanity check that the core works. Startup verified with a pulsed-VDD transient.',
    ],
    repo: 'https://github.com/piyush3i2/bandgap-reference-gpdk090',
  },
  {
    id: 'devboard',
    rank: 'B',
    status: 'Cleared',
    type: 'PCB Design',
    title: 'RP2040 + ESP32 Dev Board',
    short: 'Two microcontrollers, one PCB: RP2040 compute with ESP32 Wi-Fi and Bluetooth.',
    drops: [
      ['MCUs', '2'],
      ['Radio', 'Wi-Fi / BLE'],
      ['Tool', 'KiCad'],
    ],
    tags: ['KiCad', 'RP2040', 'ESP32', 'C++'],
    detail: [
      'Custom development board combining a Raspberry Pi RP2040 and an Espressif ESP32 module on a single PCB.',
      'Built to be compact and low-cost for IoT and embedded work, with wireless handled by the ESP32 and real-time I/O by the RP2040.',
    ],
    repo: 'https://github.com/piyush3i2/Custom-Dev-Board',
  },
  {
    id: 'spo2',
    rank: 'B',
    status: 'Cleared',
    type: 'Biomedical / Signals',
    title: 'Optical SpO2 & Heart-Rate Sensor',
    short: 'A pulse oximeter from first principles: red and IR light through a fingertip.',
    drops: [
      ['Signal', 'PPG'],
      ['Method', 'AC / DC ratio'],
      ['Output', 'SpO2, BPM'],
    ],
    tags: ['Analog front-end', 'Filtering', 'Embedded C'],
    detail: [
      'Captures optical PPG signals from a fingertip using red and infrared LEDs.',
      'Analog conditioning and digital filtering clean the signal before a microcontroller computes SpO2 from the AC / DC ratio of both wavelengths.',
      'Designed the PCB and integrated the sensor for health monitoring.',
    ],
    repo: 'https://github.com/piyush3i2/DIY-Optical-SpO-Heart-Rate-Sensor',
  },
  {
    id: 'motor',
    rank: 'B',
    status: 'Cleared',
    type: 'Hardware Prototyping',
    title: 'Analog Closed-Loop DC Motor Controller',
    short: 'PWM speed control built from op-amps and MOSFETs. No microcontroller.',
    drops: [
      ['Loop', 'Closed'],
      ['Drive', 'MOSFET'],
      ['Control', 'Analog PWM'],
    ],
    tags: ['Op-amps', 'Active filters', 'Power'],
    detail: [
      'Prototyped a closed-loop analog PWM controller integrating op-amps, active filters and MOSFET drivers.',
      'Built to handle dynamic electrical load variations safely on the lab bench.',
    ],
  },
  {
    id: 'micropad',
    rank: 'C',
    status: 'Cleared',
    type: 'Hardware + Firmware',
    title: 'RP2040 Macro Pad',
    short: 'Six keys, RGB and an OLED. Schematic, PCB, case and firmware.',
    drops: [
      ['Keys', '6'],
      ['LEDs', 'SK6812'],
      ['Display', 'SSD1306'],
    ],
    tags: ['KiCad', 'MicroPython', 'KMK'],
    detail: [
      'Compact USB macro pad with 6 MX-style keys, 4 SK6812 Mini RGB LEDs and an SSD1306 OLED.',
      'Each key sends a keyboard input and lights its LED while the OLED shows status. Firmware written with MicroPython and KMK.',
    ],
    repo: 'https://github.com/piyush3i2/microPad',
  },
  {
    id: 'chat',
    rank: 'C',
    status: 'Cleared',
    type: 'Mobile App',
    title: 'Real-Time Chatting App',
    short: 'A side quest outside hardware: live messaging built for Android.',
    drops: [
      ['Sync', 'Real-time'],
      ['UI', 'Flutter'],
      ['Native', 'Kotlin'],
    ],
    tags: ['Flutter', 'Kotlin'],
    detail: [
      'Real-time communication app built with Flutter and Kotlin.',
      'Built alongside the EC IoT Club work on electronics and app-based solutions.',
    ],
  },
]

export const skills = {
  active: {
    label: 'Active',
    hint: 'Tools I use to build',
    items: [
      { name: 'Cadence Virtuoso', desc: 'Schematic capture, ADE L / XL', used: 'Op-amp, Bandgap' },
      { name: 'Spectre / SPICE', desc: 'DC, AC, transient and noise analysis', used: 'Op-amp, Bandgap' },
      { name: 'KiCad', desc: 'Schematic and PCB layout', used: 'Dev board, Macro pad, SpO2' },
      { name: 'Xilinx Vivado', desc: 'Synthesis and FPGA prototyping', used: 'CNN accelerator' },
      { name: 'MATLAB', desc: 'Modelling and signal analysis', used: 'Coursework, DSP' },
      { name: 'STM32 toolchain', desc: 'HAL firmware, peripheral bring-up', used: 'WIN-CoE' },
      { name: 'Arduino / ESP32', desc: 'Sensor integration and IoT prototypes', used: 'EC IoT Club, Dev board' },
      { name: 'Git', desc: 'Version control, documented repos', used: 'Every project' },
    ],
  },
  passive: {
    label: 'Passive',
    hint: 'What I know how to design',
    items: [
      { name: 'Analog / mixed-signal IC design', desc: 'Amplifiers, references, current mirrors, biasing', used: 'Op-amp, Bandgap' },
      { name: 'Stability & compensation', desc: 'Phase margin, Miller, nulling resistors', used: 'Op-amp' },
      { name: 'Full-spec characterisation', desc: 'Gain, GBW, PM, slew, CMRR, PSRR, ICMR, noise, power', used: 'Op-amp, Bandgap' },
      { name: 'Hardware acceleration', desc: 'Parallel datapaths, MAC arrays, quantisation', used: 'CNN accelerator' },
      { name: 'Analog front-ends', desc: 'Conditioning, active filters, sensors', used: 'SpO2, Motor controller' },
      { name: 'Data acquisition', desc: 'Sensor interfacing, real-time streams', used: 'WIN-CoE' },
    ],
  },
  languages: {
    label: 'Languages',
    hint: 'What I write',
    items: [
      { name: 'SystemVerilog / HDL', desc: 'RTL design and testbenches', used: 'CNN accelerator' },
      { name: 'C / C++', desc: 'Embedded firmware', used: 'WIN-CoE, Dev board' },
      { name: 'Python', desc: 'Reference models, automation, MicroPython', used: 'CNN accelerator, Macro pad' },
      { name: 'MATLAB', desc: 'Numerical analysis', used: 'Coursework' },
      { name: 'Kotlin / Flutter', desc: 'Mobile apps', used: 'Chatting app' },
    ],
  },
  equipment: {
    label: 'Equipment',
    hint: 'What is on my bench',
    items: [
      { name: 'Oscilloscope', desc: 'Protocol and signal debugging', used: 'WIN-CoE, Motor controller' },
      { name: 'Function generator', desc: 'Stimulus for analog circuits', used: 'Lab work' },
      { name: 'Multimeter', desc: 'Bring-up and continuity', used: 'Every board' },
      { name: 'I2C / SPI / UART', desc: 'Bus-level debugging', used: 'WIN-CoE' },
    ],
  },
}
