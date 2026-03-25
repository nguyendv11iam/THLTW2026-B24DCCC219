import { Button, Input, InputNumber, List, Select, Space, Tabs, message } from 'antd';
import { useEffect, useState } from 'react';

const { TabPane } = Tabs;
const TYPES = ['String', 'Number', 'Date'] as const;

type FieldType = (typeof TYPES)[number];
type Book = { id: number; year: number; name: string; lastNumber: number };
type Decision = { id: number; number: string; date: string; summary: string; bookId: number; searchCount: number };
type FieldConfig = { id: number; name: string; type: FieldType };
type Diploma = { id: number; bookId: number; entryNo: number; serial: string; studentId: string; fullName: string; dob: string; decisionId: number; extra: Record<number, string | number> };
type Data = { books: Book[]; decisions: Decision[]; fields: FieldConfig[]; diplomas: Diploma[] };

const STORAGE_KEY = 'van_bang_data_v1';
const empty: Data = { books: [], decisions: [], fields: [], diplomas: [] };
const readStorage = (): Data => {
	if (typeof window === 'undefined') return empty;
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return empty;
		const parsed = JSON.parse(raw) as Partial<Data>;
		return {
			books: Array.isArray(parsed.books) ? parsed.books : [],
			decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
			fields: Array.isArray(parsed.fields) ? parsed.fields : [],
			diplomas: Array.isArray(parsed.diplomas) ? parsed.diplomas : [],
		};
	} catch {
		message.warning('Không đọc được dữ liệu, tạo mới');
		return empty;
	}
};
const nextId = (items: { id: number }[]) => (items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1);

const VanBang = () => {
	const [data, setData] = useState<Data>(() => readStorage());
	const { books, decisions, fields, diplomas } = data;
	const today = new Date().toISOString().slice(0, 10);
	const thisYear = new Date().getFullYear();
	const [bookForm, setBookForm] = useState({ year: thisYear, name: '' });
	const [decisionForm, setDecisionForm] = useState({ number: '', date: today, summary: '', bookId: undefined as number | undefined });
	const [fieldForm, setFieldForm] = useState<{ name: string; type: FieldType }>({ name: '', type: 'String' });
	const [editingFieldId, setEditingFieldId] = useState<number | null>(null);
	const [diplomaForm, setDiplomaForm] = useState({ bookId: undefined as number | undefined, serial: '', studentId: '', fullName: '', dob: '', decisionId: undefined as number | undefined });
	const [extraValues, setExtraValues] = useState<Record<number, string | number>>({});
	const [searchForm, setSearchForm] = useState({ serial: '', entryNo: '', studentId: '', fullName: '', dob: '' });
	const [searchResults, setSearchResults] = useState<Diploma[]>([]);

	useEffect(() => {
		if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
	}, [data]);

	const update = <K extends keyof Data>(key: K, value: Data[K]) => setData((prev) => ({ ...prev, [key]: value }));
	const getBook = (id: number) => books.find((b) => b.id === id);
	const getDecision = (id: number) => decisions.find((d) => d.id === id);

	const addBook = () => {
		const year = Number(bookForm.year);
		const name = bookForm.name.trim() || `Sổ năm ${year}`;
		if (!year) return message.warning('Nhập năm');
		if (books.some((b) => b.year === year)) return message.warning('Năm này đã có sổ');
		update('books', [...books, { id: nextId(books), year, name, lastNumber: 0 }]);
		setBookForm({ year: thisYear, name: '' });
	};

	const addDecision = () => {
		const number = decisionForm.number.trim();
		const bookId = decisionForm.bookId;
		if (!number || !bookId) return message.warning('Nhập đủ thông tin quyết định');
		update('decisions', [{ id: nextId(decisions), number, date: decisionForm.date, summary: decisionForm.summary, bookId, searchCount: 0 }, ...decisions]);
		setDecisionForm({ number: '', date: today, summary: '', bookId: undefined });
	};

	const saveField = () => {
		const name = fieldForm.name.trim();
		if (!name) return message.warning('Nhập tên trường');
		if (editingFieldId) update('fields', fields.map((f) => (f.id === editingFieldId ? { ...f, name, type: fieldForm.type } : f)));
		else update('fields', [...fields, { id: nextId(fields), name, type: fieldForm.type }]);
		setEditingFieldId(null);
		setFieldForm({ name: '', type: 'String' });
	};

	const addDiploma = () => {
		const { bookId, decisionId, serial, studentId, fullName, dob } = diplomaForm;
		if (!bookId || !decisionId || !serial.trim() || !studentId.trim() || !fullName.trim() || !dob) return message.warning('Nhập đủ thông tin văn bằng');
		const book = getBook(bookId);
		const decision = getDecision(decisionId);
		if (!book) return message.error('Không tìm thấy sổ');
		if (!decision || decision.bookId !== bookId) return message.warning('Quyết định không thuộc sổ này');
		const entryNo = book.lastNumber + 1;
		update('books', books.map((b) => (b.id === bookId ? { ...b, lastNumber: entryNo } : b)));
		update('diplomas', [{ id: nextId(diplomas), bookId, entryNo, serial: serial.trim(), studentId: studentId.trim(), fullName: fullName.trim(), dob, decisionId, extra: extraValues }, ...diplomas]);
		setDiplomaForm({ bookId: undefined, serial: '', studentId: '', fullName: '', dob: '', decisionId: undefined });
		setExtraValues({});
	};

	const handleSearch = () => {
		const values = Object.values(searchForm).filter((v) => String(v).trim() !== '');
		if (values.length < 2) return message.warning('Nhập ít nhất 2 tiêu chí');
		const entryNo = Number(searchForm.entryNo);
		const results = diplomas.filter((d) => {
			const matchSerial = !searchForm.serial || d.serial.toLowerCase().includes(searchForm.serial.toLowerCase());
			const matchEntry = !searchForm.entryNo || d.entryNo === entryNo;
			const matchStudent = !searchForm.studentId || d.studentId.toLowerCase().includes(searchForm.studentId.toLowerCase());
			const matchName = !searchForm.fullName || d.fullName.toLowerCase().includes(searchForm.fullName.toLowerCase());
			const matchDob = !searchForm.dob || d.dob === searchForm.dob;
			return matchSerial && matchEntry && matchStudent && matchName && matchDob;
		});
		setSearchResults(results);
		if (!results.length) return;
		const countMap: Record<number, number> = {};
		results.forEach((r) => (countMap[r.decisionId] = (countMap[r.decisionId] || 0) + 1));
		update('decisions', decisions.map((d) => (countMap[d.id] ? { ...d, searchCount: d.searchCount + countMap[d.id] } : d)));
	};

	return (
		<Tabs defaultActiveKey="books">
			<TabPane tab="Sổ văn bằng" key="books">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Space wrap>
						<InputNumber min={2000} value={bookForm.year} onChange={(v) => setBookForm({ ...bookForm, year: Number(v) || thisYear })} />
						<Input placeholder="Tên sổ (tuỳ chọn)" value={bookForm.name} onChange={(e) => setBookForm({ ...bookForm, name: e.target.value })} />
						<Button type="primary" onClick={addBook}>Thêm</Button>
					</Space>
					<List bordered dataSource={books} renderItem={(b) => (
						<List.Item actions={[<a onClick={() => update('books', books.filter((x) => x.id !== b.id))}>Xóa</a>]}> 
							{b.year} - {b.name} (Số vào sổ: {b.lastNumber})
						</List.Item>
					)} />
				</Space>
			</TabPane>

			<TabPane tab="Quyết định" key="decisions">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Space wrap>
						<Input placeholder="Số QĐ" value={decisionForm.number} onChange={(e) => setDecisionForm({ ...decisionForm, number: e.target.value })} />
						<Input type="date" value={decisionForm.date} onChange={(e) => setDecisionForm({ ...decisionForm, date: e.target.value })} />
						<Input placeholder="Trích yếu" value={decisionForm.summary} onChange={(e) => setDecisionForm({ ...decisionForm, summary: e.target.value })} />
						<Select placeholder="Sổ văn bằng" value={decisionForm.bookId} onChange={(v) => setDecisionForm({ ...decisionForm, bookId: v })} style={{ width: 180 }} options={books.map((b) => ({ value: b.id, label: `${b.name || 'Sổ'} - ${b.year}` }))} />
						<Button type="primary" onClick={addDecision}>Thêm</Button>
					</Space>
					<List bordered dataSource={decisions} renderItem={(d) => (
						<List.Item actions={[<a onClick={() => update('decisions', decisions.filter((x) => x.id !== d.id))}>Xóa</a>]}> 
							{d.number} - {d.date} - {d.summary} (Sổ {getBook(d.bookId)?.year || '--'}) - Lượt tra cứu: {d.searchCount}
						</List.Item>
					)} />
				</Space>
			</TabPane>

			<TabPane tab="Cấu hình phụ lục" key="fields">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Space wrap>
						<Input placeholder="Tên trường" value={fieldForm.name} onChange={(e) => setFieldForm({ ...fieldForm, name: e.target.value })} />
						<Select value={fieldForm.type} onChange={(v) => setFieldForm({ ...fieldForm, type: v })} style={{ width: 140 }} options={TYPES.map((t) => ({ value: t, label: t }))} />
						<Button type="primary" onClick={saveField}>{editingFieldId ? 'Lưu' : 'Thêm'}</Button>
					</Space>
					<List bordered dataSource={fields} renderItem={(f) => (
						<List.Item actions={[<a onClick={() => { setFieldForm({ name: f.name, type: f.type }); setEditingFieldId(f.id); }}>Sửa</a>, <a onClick={() => update('fields', fields.filter((x) => x.id !== f.id))}>Xóa</a>]}> 
							{f.name} ({f.type})
						</List.Item>
					)} />
				</Space>
			</TabPane>

			<TabPane tab="Thông tin văn bằng" key="diplomas">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Space wrap>
						<Select placeholder="Sổ văn bằng" value={diplomaForm.bookId} onChange={(v) => setDiplomaForm({ ...diplomaForm, bookId: v, decisionId: undefined })} style={{ width: 160 }} options={books.map((b) => ({ value: b.id, label: `${b.name || 'Sổ'} - ${b.year}` }))} />
						<Select placeholder="Quyết định" value={diplomaForm.decisionId} onChange={(v) => setDiplomaForm({ ...diplomaForm, decisionId: v })} style={{ width: 160 }} options={decisions.filter((d) => d.bookId === diplomaForm.bookId).map((d) => ({ value: d.id, label: d.number }))} />
						<Input placeholder="Số hiệu" value={diplomaForm.serial} onChange={(e) => setDiplomaForm({ ...diplomaForm, serial: e.target.value })} />
						<Input placeholder="Mã SV" value={diplomaForm.studentId} onChange={(e) => setDiplomaForm({ ...diplomaForm, studentId: e.target.value })} />
						<Input placeholder="Họ tên" value={diplomaForm.fullName} onChange={(e) => setDiplomaForm({ ...diplomaForm, fullName: e.target.value })} />
						<Input type="date" value={diplomaForm.dob} onChange={(e) => setDiplomaForm({ ...diplomaForm, dob: e.target.value })} />
						<Button type="primary" onClick={addDiploma}>Thêm</Button>
					</Space>
					<Space wrap>
						{fields.map((f) => (
							<div key={f.id}>
								<div style={{ fontSize: 12 }}>{f.name}</div>
								{f.type === 'Number' ? (
									<InputNumber value={extraValues[f.id] as number} onChange={(v) => setExtraValues({ ...extraValues, [f.id]: Number(v) || 0 })} />
								) : (
									<Input type={f.type === 'Date' ? 'date' : 'text'} value={extraValues[f.id] as string} onChange={(e) => setExtraValues({ ...extraValues, [f.id]: e.target.value })} />
								)}
							</div>
						))}
					</Space>
					<List bordered dataSource={diplomas} renderItem={(d) => (
						<List.Item actions={[<a onClick={() => update('diplomas', diplomas.filter((x) => x.id !== d.id))}>Xóa</a>]}> 
							Sổ {getBook(d.bookId)?.year || '--'} - Số vào sổ {d.entryNo} - {d.serial} - {d.studentId} - {d.fullName} - {d.dob} - QĐ {getDecision(d.decisionId)?.number || '--'}
						</List.Item>
					)} />
				</Space>
			</TabPane>

			<TabPane tab="Tra cứu" key="search">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Space wrap>
						<Input placeholder="Số hiệu" value={searchForm.serial} onChange={(e) => setSearchForm({ ...searchForm, serial: e.target.value })} />
						<Input placeholder="Số vào sổ" value={searchForm.entryNo} onChange={(e) => setSearchForm({ ...searchForm, entryNo: e.target.value })} />
						<Input placeholder="Mã SV" value={searchForm.studentId} onChange={(e) => setSearchForm({ ...searchForm, studentId: e.target.value })} />
						<Input placeholder="Họ tên" value={searchForm.fullName} onChange={(e) => setSearchForm({ ...searchForm, fullName: e.target.value })} />
						<Input type="date" value={searchForm.dob} onChange={(e) => setSearchForm({ ...searchForm, dob: e.target.value })} />
						<Button type="primary" onClick={handleSearch}>Tra cứu</Button>
					</Space>
					<List bordered dataSource={searchResults} renderItem={(d) => (
						<List.Item>Số hiệu {d.serial} - Số vào sổ {d.entryNo} - {d.studentId} - {d.fullName} - {d.dob} - QĐ {getDecision(d.decisionId)?.number || '--'}</List.Item>
					)} />
				</Space>
			</TabPane>
		</Tabs>
	);
};

export default VanBang;
